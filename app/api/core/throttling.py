"""Limite de requisições com o IP real de quem acessa.

O front (Next) chama a API pelo servidor, então todo visitante chegaria com o
mesmo IP e dividiria um único limite anônimo (login, cadastro, nova senha). O
Next repassa o IP do visitante em X-Trocai-Client-IP; a API só acredita nele
quando vem junto o token interno (TROCAI_PROXY_TOKEN), que ninguém de fora tem.
"""

import ipaddress

from django.conf import settings
from django.utils.crypto import constant_time_compare
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


class ProxiedClientIpMixin:
    def get_ident(self, request):
        token = getattr(settings, "TROCAI_PROXY_TOKEN", "")
        sent = request.META.get("HTTP_X_TROCAI_PROXY_TOKEN", "")
        if token and constant_time_compare(sent, token):
            client_ip = request.META.get("HTTP_X_TROCAI_CLIENT_IP", "").strip()
            try:
                return str(ipaddress.ip_address(client_ip))
            except ValueError:
                pass
        return super().get_ident(request)


class ProxiedAnonRateThrottle(ProxiedClientIpMixin, AnonRateThrottle):
    pass


class ProxiedUserRateThrottle(ProxiedClientIpMixin, UserRateThrottle):
    pass
