"""Limite de requisições pelo IP real de quem acessa.

Quem chega na API, em produção:
- o servidor do Next (loopback), que repassa o IP do visitante em
  X-Trocai-Client-IP junto com o token interno (TROCAI_PROXY_TOKEN);
- o cloudflared (loopback), para quem chama a API pública direto: o
  Cloudflare sobrescreve o CF-Connecting-IP com o IP de verdade.

X-Forwarded-For nunca é usado: vem do cliente e trocá-lo a cada pedido daria
um limite novo a cada pedido. Endereços IPv6 contam por /64 (uma casa costuma
receber a faixa inteira).
"""

import ipaddress

from django.conf import settings
from django.utils.crypto import constant_time_compare
from rest_framework.throttling import AnonRateThrottle, UserRateThrottle


def _normalize(value):
    try:
        address = ipaddress.ip_address(value.strip())
    except ValueError:
        return None
    if address.version == 6:
        if address.scope_id:
            return None
        return str(ipaddress.ip_network(f"{address}/64", strict=False))
    return str(address)


def _is_loopback(value):
    try:
        return ipaddress.ip_address(value).is_loopback
    except ValueError:
        return False


class ProxiedClientIpMixin:
    def get_ident(self, request):
        meta = request.META
        remote = meta.get("REMOTE_ADDR", "")
        token = getattr(settings, "TROCAI_PROXY_TOKEN", "")
        if token and constant_time_compare(meta.get("HTTP_X_TROCAI_PROXY_TOKEN", ""), token):
            client = _normalize(meta.get("HTTP_X_TROCAI_CLIENT_IP", ""))
            if client:
                return client
        if _is_loopback(remote):
            client = _normalize(meta.get("HTTP_CF_CONNECTING_IP", ""))
            if client:
                return client
        return _normalize(remote) or remote


class ProxiedAnonRateThrottle(ProxiedClientIpMixin, AnonRateThrottle):
    pass


class ProxiedUserRateThrottle(ProxiedClientIpMixin, UserRateThrottle):
    pass
