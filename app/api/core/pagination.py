from rest_framework.pagination import PageNumberPagination


class DefaultPagination(PageNumberPagination):
    # O front pede páginas maiores (?page_size=) para listas que mostra inteiras,
    # como "Meus itens", trocas e avisos.
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 100
