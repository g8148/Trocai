from django.db import migrations


def link_conversations(apps, schema_editor):
    # Mesma regra de chat.services.get_or_create_conversation, com os models
    # históricos: conversa do item entre as duas partes, criada se faltar.
    Loan = apps.get_model("loans", "Loan")
    Conversation = apps.get_model("chat", "Conversation")

    for loan in Loan.objects.filter(conversation__isnull=True).iterator():
        conversation = (
            Conversation.objects.filter(item_id=loan.item_id)
            .filter(participants=loan.borrower_id)
            .filter(participants=loan.lender_id)
            .first()
        )
        if conversation is None:
            conversation = Conversation.objects.create(item_id=loan.item_id)
            conversation.participants.set([loan.borrower_id, loan.lender_id])
        loan.conversation_id = conversation.id
        loan.save(update_fields=["conversation"])


class Migration(migrations.Migration):

    dependencies = [
        ("loans", "0006_loan_conversation"),
    ]

    operations = [
        migrations.RunPython(link_conversations, reverse_code=migrations.RunPython.noop),
    ]
