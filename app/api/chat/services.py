from .models import Conversation


def get_or_create_conversation(item, user_a, user_b) -> Conversation:
    """Devolve a conversa do item entre as duas pessoas, criando se preciso."""
    conversation = (
        Conversation.objects.filter(item=item)
        .filter(participants=user_a)
        .filter(participants=user_b)
        .first()
    )
    if conversation:
        return conversation

    conversation = Conversation.objects.create(item=item)
    conversation.participants.set([user_a, user_b])
    return conversation
