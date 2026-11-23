def group_auth_endpoints(result, generator, request, public):
    """Junta as rotas do dj-rest-auth (tag automática "auth") na seção "Autenticação"."""
    for operations in result.get("paths", {}).values():
        for operation in operations.values():
            if isinstance(operation, dict) and "tags" in operation:
                operation["tags"] = ["Autenticação" if tag == "auth" else tag for tag in operation["tags"]]
    return result
