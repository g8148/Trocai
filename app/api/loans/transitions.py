"""Regras de transição do empréstimo.

Fonte única para saber quem pode fazer o quê em cada status: as views
validam as ações por aqui e o serializer expõe `available_actions` a partir
da mesma tabela, então a tela nunca mostra um botão que a API recusaria.
"""

from typing import Literal, NamedTuple

from rest_framework.exceptions import PermissionDenied, ValidationError

from .models import Loan

S = Loan.StatusChoices

Role = Literal["lender", "borrower"]


class ActionRule(NamedTuple):
    role: Literal["lender", "borrower", "any"]
    from_statuses: frozenset[str]
    to_status: str | None
    error: str


# A ordem das chaves é a ordem em que `available_actions` devolve as ações.
ACTIONS: dict[str, ActionRule] = {
    "approve": ActionRule(
        "lender", frozenset({S.PENDING}), S.APPROVED,
        "Apenas empréstimos pendentes podem ser aprovados.",
    ),
    "reject": ActionRule(
        "lender", frozenset({S.PENDING}), S.REJECTED,
        "Apenas empréstimos pendentes podem ser rejeitados.",
    ),
    "pickup": ActionRule(
        "borrower", frozenset({S.APPROVED}), S.IN_PROGRESS,
        "Apenas empréstimos aprovados podem ter a retirada confirmada.",
    ),
    "return": ActionRule(
        "lender", frozenset({S.IN_PROGRESS, S.OVERDUE}), S.RETURNED,
        "Apenas empréstimos em andamento ou atrasados podem ser devolvidos.",
    ),
    "review": ActionRule(
        "any", frozenset({S.RETURNED}), None,
        "Apenas empréstimos devolvidos podem ser avaliados.",
    ),
    "cancel": ActionRule(
        "borrower", frozenset({S.PENDING, S.APPROVED}), S.CANCELLED,
        "Apenas empréstimos pendentes ou aprovados podem ser cancelados.",
    ),
    "dispute": ActionRule(
        "any", frozenset({S.IN_PROGRESS, S.OVERDUE}), S.DISPUTED,
        "Só é possível abrir disputa de empréstimos em andamento ou atrasados.",
    ),
}


def role_of(loan: Loan, user) -> Role | None:
    if user.pk == loan.lender_id:
        return "lender"
    if user.pk == loan.borrower_id:
        return "borrower"
    return None


def _has_reviewed(loan: Loan, user, reviewed_loan_ids) -> bool:
    if reviewed_loan_ids is not None:
        return loan.pk in reviewed_loan_ids
    return loan.reviews.filter(reviewer=user, is_deleted=False).exists()


def _allowed(loan: Loan, user, action: str, reviewed_loan_ids=None) -> bool:
    rule = ACTIONS[action]
    role = role_of(loan, user)
    if role is None or rule.role not in ("any", role):
        return False
    if loan.status not in rule.from_statuses:
        return False
    if action == "review" and _has_reviewed(loan, user, reviewed_loan_ids):
        return False
    return True


def available_actions(loan: Loan, user, reviewed_loan_ids: set | None = None) -> list[str]:
    """`reviewed_loan_ids` (ids dos loans que `user` já avaliou) evita uma
    consulta por empréstimo quando a lista inteira é avaliada de uma vez."""
    return [
        action for action in ACTIONS if _allowed(loan, user, action, reviewed_loan_ids)
    ]


def check(loan: Loan, user, action: str) -> None:
    """Levanta 403 se o papel não pode a ação e 400 se o status não permite."""
    rule = ACTIONS[action]
    role = role_of(loan, user)
    if role is None or rule.role not in ("any", role):
        raise PermissionDenied()
    if loan.status not in rule.from_statuses:
        raise ValidationError({"detail": rule.error})
