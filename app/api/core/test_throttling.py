from unittest import mock

from django.core.cache import cache
from django.test import override_settings
from rest_framework.test import APITestCase

from core.throttling import ProxiedAnonRateThrottle

TOKEN = 'segredo-de-teste'


@override_settings(TROCAI_PROXY_TOKEN=TOKEN)
class ProxiedClientIpThrottleTests(APITestCase):
    """O Next chama a API pelo servidor: sem o IP real, todo visitante
    dividiria o mesmo limite de requisições anônimas."""

    url = '/api/auth/login/'

    def setUp(self):
        cache.clear()
        patcher = mock.patch.object(
            ProxiedAnonRateThrottle, 'THROTTLE_RATES', {'anon': '2/minute'}
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def _post(self, ip=None, token=TOKEN):
        headers = {}
        if ip:
            headers['HTTP_X_TROCAI_CLIENT_IP'] = ip
        if token:
            headers['HTTP_X_TROCAI_PROXY_TOKEN'] = token
        return self.client.post(self.url, {}, format='json', **headers).status_code

    def test_anon_throttle_separates_client_ips_with_token_returns_429_per_ip(self):
        self.assertEqual([self._post('203.0.113.1') for _ in range(3)][-1], 429)
        self.assertNotEqual(self._post('203.0.113.2'), 429)

    def test_anon_throttle_ignores_client_ip_without_token(self):
        self._post('203.0.113.1', token=None)
        self._post('203.0.113.2', token=None)
        self.assertEqual(self._post('203.0.113.3', token=None), 429)

    def test_anon_throttle_ignores_client_ip_with_wrong_token(self):
        self._post('203.0.113.1', token='errado')
        self._post('203.0.113.2', token='errado')
        self.assertEqual(self._post('203.0.113.3', token='errado'), 429)

    @override_settings(TROCAI_PROXY_TOKEN='')
    def test_anon_throttle_ignores_client_ip_when_token_unset(self):
        self._post('203.0.113.1', token='')
        self._post('203.0.113.2', token='')
        self.assertEqual(self._post('203.0.113.3', token=''), 429)

    def test_anon_throttle_ignores_invalid_client_ip(self):
        self._post('não é ip')
        self._post('também não')
        self.assertEqual(self._post('nem isso'), 429)


class DirectClientIpThrottleTests(APITestCase):
    """Chamadas direto na API pública (pelo Cloudflare Tunnel, sem o Next)."""

    url = '/api/auth/login/'

    def setUp(self):
        cache.clear()
        patcher = mock.patch.object(
            ProxiedAnonRateThrottle, 'THROTTLE_RATES', {'anon': '2/minute'}
        )
        patcher.start()
        self.addCleanup(patcher.stop)

    def _post(self, **headers):
        return self.client.post(self.url, {}, format='json', **headers).status_code

    def test_anon_throttle_ignores_forged_forwarded_for_returns_429(self):
        # X-Forwarded-For vem do cliente: trocar a cada pedido não pode
        # render um limite novo.
        self._post(HTTP_X_FORWARDED_FOR='1.1.1.1')
        self._post(HTTP_X_FORWARDED_FOR='2.2.2.2')
        self.assertEqual(self._post(HTTP_X_FORWARDED_FOR='3.3.3.3'), 429)

    def test_anon_throttle_uses_cloudflare_ip_from_tunnel(self):
        # O cloudflared roda na própria máquina (loopback) e o Cloudflare
        # sobrescreve o CF-Connecting-IP: um visitante não gasta o do outro.
        for _ in range(3):
            last = self._post(HTTP_CF_CONNECTING_IP='198.51.100.1')
        self.assertEqual(last, 429)
        self.assertNotEqual(self._post(HTTP_CF_CONNECTING_IP='198.51.100.2'), 429)

    def test_anon_throttle_ignores_cloudflare_header_from_outside(self):
        remote = {'REMOTE_ADDR': '203.0.113.50'}
        self._post(HTTP_CF_CONNECTING_IP='198.51.100.1', **remote)
        self._post(HTTP_CF_CONNECTING_IP='198.51.100.2', **remote)
        self.assertEqual(self._post(HTTP_CF_CONNECTING_IP='198.51.100.3', **remote), 429)

    @override_settings(TROCAI_PROXY_TOKEN=TOKEN)
    def test_anon_throttle_groups_ipv6_by_64(self):
        headers = {'HTTP_X_TROCAI_PROXY_TOKEN': TOKEN}
        self._post(HTTP_X_TROCAI_CLIENT_IP='2001:db8:1:2::1', **headers)
        self._post(HTTP_X_TROCAI_CLIENT_IP='2001:db8:1:2::2', **headers)
        self.assertEqual(
            self._post(HTTP_X_TROCAI_CLIENT_IP='2001:db8:1:2:ffff::3', **headers), 429
        )

    @override_settings(TROCAI_PROXY_TOKEN=TOKEN)
    def test_anon_throttle_rejects_scoped_ipv6(self):
        headers = {'HTTP_X_TROCAI_PROXY_TOKEN': TOKEN}
        self._post(HTTP_X_TROCAI_CLIENT_IP='fe80::1%a', **headers)
        self._post(HTTP_X_TROCAI_CLIENT_IP='fe80::1%b', **headers)
        self.assertEqual(self._post(HTTP_X_TROCAI_CLIENT_IP='fe80::1%c', **headers), 429)


class ThrottleCacheTests(APITestCase):
    def test_throttle_cache_is_shared_between_workers(self):
        # LocMemCache é por processo: com 3 workers do gunicorn o limite
        # valeria até 3 vezes o configurado.
        from django.conf import settings

        self.assertEqual(
            settings.CACHES['default']['BACKEND'],
            'django.core.cache.backends.db.DatabaseCache',
        )
