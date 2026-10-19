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
