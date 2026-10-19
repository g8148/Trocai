"""Dados de demonstração: quatro vizinhos em Joaçaba, itens e trocas em todos os status.

Pode rodar quantas vezes quiser: usuários e itens são reaproveitados e as
trocas, conversas, avaliações e avisos dos vizinhos de demonstração são
recriados com datas relativas a hoje.
"""

from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
from django.utils import timezone

from chat.models import Conversation, Message
from chat.services import get_or_create_conversation
from items.models import Item, ItemImage, SubCategory
from loans.models import Loan
from loans.views import sync_item_availability
from notifications.models import Notification
from reports.models import Report
from reviews.models import Review

User = get_user_model()

PASSWORD = "Trocai#2026"

NEIGHBORS = [
    {
        "key": "ana",
        "first_name": "Ana",
        "last_name": "Souza",
        "cpf": "900.000.000-01",
        "phone": "(49) 99900-0001",
        "zip_code": "89600-000",
        "street": "Rua XV de Novembro, 210",
        "neighborhood": "Centro",
        "coords": (-27.1752, -51.5045),
    },
    {
        "key": "marina",
        "first_name": "Marina",
        "last_name": "Silva",
        "cpf": "900.000.000-02",
        "phone": "(49) 99900-0002",
        "zip_code": "89600-000",
        "street": "Rua Getúlio Vargas, 455",
        "neighborhood": "Centro",
        "coords": (-27.1716, -51.5098),
    },
    {
        "key": "joel",
        "first_name": "Joel",
        "last_name": "Pereira",
        "cpf": "900.000.000-03",
        "phone": "(49) 99900-0003",
        "zip_code": "89600-000",
        "street": "Rua Roberto Trompowsky, 80",
        "neighborhood": "Santa Tereza",
        "coords": (-27.1834, -51.4987),
    },
    {
        "key": "rita",
        "first_name": "Rita",
        "last_name": "Moraes",
        "cpf": "900.000.000-04",
        "phone": "(49) 99900-0004",
        "zip_code": "89600-000",
        "street": "Rua Frei Bruno, 1020",
        "neighborhood": "Vila Pedrini",
        "coords": (-27.1601, -51.4931),
    },
]

# (dono, nome, subcategoria, condição, uso, foto, descrição, aceita reserva)
ITEMS = [
    ("marina", "Furadeira de impacto Bosch 700 W", "Furadeira / Parafusadeira", "good", "hobby",
     "furadeira-bosch-usada.png", "Acompanha maleta, duas brocas para concreto e uma para madeira.", True),
    ("joel", "Escada de alumínio, 7 degraus", "Andaime / Escada", "good", "semi_professional",
     "escada-extensivel-usada.png", "Leve e firme. Cabe no porta-malas de um carro médio.", True),
    ("rita", "Esmerilhadeira angular 4 1/2", "Esmerilhadeira", "used", "semi_professional",
     "esmerilhadeira-usada.png", "Vai com um disco de corte e um de desbaste. Use óculos.", True),
    ("joel", "Kit de pintura residencial", "Equipamentos de Pintura", "used", "hobby",
     "pintura-residencial.png", "Rolos, bandeja, extensor e lona. Lave os rolos antes de devolver.", True),
    ("ana", "Martelo de unha", "Martelo / Marreta", "good", "hobby",
     "martelo-usado.png", "Cabo de madeira, ótimo para pregar quadros.", True),
    ("marina", "Marreta de 5 kg", "Martelo / Marreta", "worn", "professional",
     "marreta-demolicao-usada.png", "Para demolição leve. O cabo tem marcas de uso.", False),
    ("rita", "Jogo de chaves de fenda e Philips", "Chaves de Fenda e Philips", "good", "hobby",
     "chave-fenda-usada.png", "Seis chaves, da pequena de eletrônica até a grande.", True),
    ("ana", "Parafusadeira a bateria", "Furadeira / Parafusadeira", "new", "hobby",
     "furadeira-bosch-usada.png", "Duas baterias e carregador. Ideal para montar móveis.", True),
    ("joel", "Cortador de grama elétrico", "Cortador de Grama", "good", "hobby",
     None, "Cabo de 20 metros. Para gramados pequenos e médios.", True),
    ("marina", "Nível a laser", "Nível / Trena", "new", "semi_professional",
     None, "Linhas horizontal e vertical. Pilhas incluídas.", True),
    ("rita", "Lavadora de alta pressão", "Lavadora de Alta Pressão", "good", "hobby",
     None, "1.800 libras. Ótima para calçada e carro.", False),
    ("ana", "Serra tico-tico", "Serra Tico-Tico", "used", "semi_professional",
     None, "Com três lâminas para madeira.", True),
]


class Command(BaseCommand):
    help = "Cria vizinhos, itens e trocas de demonstração em Joaçaba (idempotente)."

    def add_arguments(self, parser):
        parser.add_argument("--force", action="store_true", help="Roda mesmo com DEBUG=False.")

    def handle(self, *args, **options):
        if not settings.DEBUG and not options["force"]:
            raise CommandError("seed_demo só roda com DEBUG=True (ou com --force).")

        call_command("seed_categories", stdout=self.stdout)
        with transaction.atomic():
            users = self._users()
            items = self._items(users)
            self._reset(users)
            self._loans(users, items)

        self.stdout.write(self.style.SUCCESS(
            f"Demonstração pronta: {len(users)} vizinhos, {len(items)} itens. "
            f"Entre com <nome>@demo.trocai e a senha {PASSWORD}."
        ))

    def _users(self):
        users = {}
        for data in NEIGHBORS:
            email = f"{data['key']}@demo.trocai"
            user = User.objects.filter(email=email).first()
            if user is None:
                user = User.objects.create_user(
                    username=f"{data['key']}.demo",
                    email=email,
                    password=PASSWORD,
                    cpf=data["cpf"],
                )
            else:
                user.set_password(PASSWORD)
                user.save(update_fields=["password"])
            # update() não dispara a geocodificação: as coordenadas já são reais.
            User.objects.filter(pk=user.pk).update(
                first_name=data["first_name"],
                last_name=data["last_name"],
                phone=data["phone"],
                zip_code=data["zip_code"],
                street=data["street"],
                neighborhood=data["neighborhood"],
                city="Joaçaba",
                state="SC",
                latitude=data["coords"][0],
                longitude=data["coords"][1],
                geocoding_failed=False,
                search_radius_km=5,
                email_verified=True,
            )
            user.refresh_from_db()
            self._verify_email(user)
            users[data["key"]] = user
        return users

    def _verify_email(self, user):
        try:
            from allauth.account.models import EmailAddress
        except ImportError:
            return
        EmailAddress.objects.update_or_create(
            user=user, email=user.email, defaults={"verified": True, "primary": True}
        )

    def _items(self, users):
        base = settings.FRONTEND_URL.rstrip("/")
        items = {}
        for owner, name, sub, condition, usage, photo, description, reservation in ITEMS:
            subcategory = SubCategory.objects.filter(name=sub).first()
            item, _ = Item.objects.update_or_create(
                owner=users[owner],
                name=name,
                defaults={
                    "description": description,
                    "subcategory": subcategory,
                    "condition": condition,
                    "segregation": usage,
                    "allow_reservation": reservation,
                    "is_active": True,
                    "is_deleted": False,
                    "availability": Item.AvailabilityChoices.AVAILABLE,
                },
            )
            item.images.all().delete()
            if photo:
                ItemImage.objects.create(item=item, image=f"{base}/demo-items/{photo}", is_cover=True)
            items[name] = item
        return items

    def _reset(self, users):
        # Só o que é inteiramente entre vizinhos de demonstração: trocas e
        # conversas com pessoas reais ficam intactas mesmo com --force.
        ids = [user.id for user in users.values()]
        loans = Loan.objects.filter(borrower_id__in=ids, lender_id__in=ids)
        Report.objects.filter(target_loan__in=loans).delete()
        Review.objects.filter(loan__in=loans).delete()
        loans.delete()
        Conversation.objects.filter(participants__in=ids).exclude(
            participants__in=User.objects.exclude(id__in=ids)
        ).distinct().delete()
        Notification.objects.filter(recipient_id__in=ids, related_object_type="loan").exclude(
            related_object_id__in=Loan.objects.exclude(borrower_id__in=ids, lender_id__in=ids).values("id")
        ).delete()

    def _loan(self, items, users, name, borrower, status, start, days, messages=(), **extra):
        now = timezone.now()
        item = items[name]
        lender = item.owner
        borrower = users[borrower]
        conversation = get_or_create_conversation(item, borrower, lender)
        loan = Loan.objects.create(
            item=item,
            borrower=borrower,
            lender=lender,
            status=status,
            pickup_date=now + timedelta(days=start),
            expected_return_date=now + timedelta(days=start + days),
            conversation=conversation,
            **extra,
        )
        for sender, text in messages:
            Message.objects.create(
                conversation=conversation,
                sender=lender if sender == "lender" else borrower,
                content=text,
            )
        return loan

    def _notify(self, user, kind, title, message, loan, read=False):
        Notification.objects.create(
            recipient=user,
            type=kind,
            title=title,
            message=message,
            related_object_type="loan",
            related_object_id=loan.id,
            is_read=read,
        )

    def _loans(self, users, items):
        ana, marina, joel, rita = (users[key] for key in ("ana", "marina", "joel", "rita"))
        now = timezone.now()

        # Ana pegando: aceito, esperando a retirada.
        approved = self._loan(items, users, "Furadeira de impacto Bosch 700 W", "ana", "approved", 2, 3, [
            ("borrower", "Oi, Marina! Preciso furar a parede da sala no fim de semana."),
            ("lender", "Oi, Ana! Pode buscar na quarta depois das 18h. Moro perto da praça."),
            ("borrower", "Perfeito, passo às 18h30. Obrigada!"),
        ])
        self._notify(ana, "loan_approved", "Empréstimo aprovado",
                     "Marina aprovou seu pedido de empréstimo de Furadeira de impacto Bosch 700 W.", approved)

        # Ana pegando: com ela, devolução em dois dias.
        in_progress = self._loan(items, users, "Escada de alumínio, 7 degraus", "ana", "in_progress", -3, 5, [
            ("lender", "A escada está no portão, pode pegar quando quiser."),
            ("borrower", "Peguei! Devolvo até o fim da semana."),
        ])
        self._notify(ana, "return_reminder", "Lembrete de devolução",
                     "Devolva a escada do Joel até a data combinada.", in_progress)

        # Ana pegando: atrasado.
        overdue = self._loan(items, users, "Esmerilhadeira angular 4 1/2", "ana", "overdue", -8, 4, [
            ("lender", "Oi, Ana, tudo certo com a esmerilhadeira?"),
        ])
        self._notify(ana, "return_overdue", "Devolução atrasada",
                     "A devolução de Esmerilhadeira angular 4 1/2 está atrasada.", overdue)

        # Ana pegando: devolvido, falta avaliar.
        to_review = self._loan(items, users, "Kit de pintura residencial", "ana", "returned", -14, 4, [
            ("borrower", "Devolvi os rolos lavados. Valeu, Joel!"),
            ("lender", "Recebi, tudo certo. Obrigado!"),
        ], actual_return_date=now - timedelta(days=9))
        Review.objects.create(loan=to_review, reviewer=joel, reviewed_user=ana,
                              item_rating=5, user_rating=5, description="Devolveu tudo limpo e no prazo.")
        self._notify(ana, "return_reminder", "Devolução confirmada",
                     "A devolução de Kit de pintura residencial foi registrada. Não esqueça de deixar uma avaliação!",
                     to_review, read=True)

        # Ana emprestando: pedido novo de Joel esperando resposta.
        pending = self._loan(items, users, "Martelo de unha", "joel", "pending", 3, 2, [
            ("borrower", "Oi, Ana! Posso pegar o martelo para pendurar uns quadros?"),
        ], borrower_notes="Preciso para pendurar quadros.")
        self._notify(ana, "loan_request", "Nova solicitação de empréstimo",
                     "Joel quer pegar emprestado: Martelo de unha.", pending)

        # Ana emprestando: reserva futura de Rita para a parafusadeira.
        reserved = self._loan(items, users, "Parafusadeira a bateria", "rita", "pending", 6, 3)
        self._notify(ana, "loan_request", "Nova solicitação de empréstimo",
                     "Rita quer pegar emprestado: Parafusadeira a bateria.", reserved, read=True)

        # Ana emprestando: devolvido e avaliado pelos dois.
        done = self._loan(items, users, "Serra tico-tico", "marina", "returned", -30, 3, [
            ("borrower", "Serra ótima, cortou tudo."),
        ], actual_return_date=now - timedelta(days=26))
        Review.objects.create(loan=done, reviewer=marina, reviewed_user=ana,
                              item_rating=4, user_rating=5, description="Serra boa, só a lâmina já está gasta.")
        Review.objects.create(loan=done, reviewer=ana, reviewed_user=marina,
                              item_rating=5, user_rating=5, description="Cuidou bem e devolveu no prazo.")

        # Histórico de outros vizinhos, para notas e lista de concluídas.
        drill_done = self._loan(items, users, "Furadeira de impacto Bosch 700 W", "joel", "returned", -40, 3,
                                actual_return_date=now - timedelta(days=36))
        Review.objects.create(loan=drill_done, reviewer=joel, reviewed_user=marina,
                              item_rating=5, user_rating=5,
                              description="Furadeira forte, veio limpa e com as brocas. Marina foi super atenciosa.")
        drill_done_2 = self._loan(items, users, "Furadeira de impacto Bosch 700 W", "rita", "returned", -25, 2,
                                  actual_return_date=now - timedelta(days=22))
        Review.objects.create(loan=drill_done_2, reviewer=rita, reviewed_user=marina,
                              item_rating=4, user_rating=5,
                              description="Funcionou bem, só a maleta está com o fecho meio solto.")
        Review.objects.create(loan=drill_done, reviewer=marina, reviewed_user=joel,
                              item_rating=5, user_rating=5, description="Devolveu tudo certinho.")
        Review.objects.create(loan=drill_done_2, reviewer=marina, reviewed_user=rita,
                              item_rating=5, user_rating=5, description="Pontual e cuidadosa.")

        self._loan(items, users, "Lavadora de alta pressão", "ana", "rejected", 1, 2)
        self._notify(ana, "loan_rejected", "Solicitação recusada",
                     "Rita não pôde atender seu pedido de empréstimo de Lavadora de alta pressão.",
                     Loan.objects.filter(item=items["Lavadora de alta pressão"], borrower=ana).first(), read=True)
        self._loan(items, users, "Nível a laser", "joel", "cancelled", 2, 2)

        # Joel e Rita pegaram a furadeira e o nível: o nível aparece em "Quem
        # pegou isso também pegou". As chaves, só Joel pegou, então não aparecem
        # ali (a coocorrência pede pelo menos dois vizinhos).
        history = [
            self._loan(items, users, "Nível a laser", "joel", "returned", -60, 2,
                       actual_return_date=now - timedelta(days=58)),
            self._loan(items, users, "Nível a laser", "rita", "returned", -45, 2,
                       actual_return_date=now - timedelta(days=43)),
            self._loan(items, users, "Jogo de chaves de fenda e Philips", "joel", "returned", -50, 3,
                       actual_return_date=now - timedelta(days=47)),
        ]
        # Já avaliadas pelos dois: o demo só deixa pendente a avaliação da Ana.
        for loan in history:
            Review.objects.create(loan=loan, reviewer=loan.borrower, reviewed_user=loan.lender,
                                  item_rating=5, user_rating=5, description="Tudo certo, recomendo.")
            Review.objects.create(loan=loan, reviewer=loan.lender, reviewed_user=loan.borrower,
                                  item_rating=5, user_rating=5, description="Devolveu no prazo.")

        # Ana perguntou das chaves sem pedir: o Início recomenda outras
        # ferramentas manuais ("Parecido com o que você procurou").
        chaves = items["Jogo de chaves de fenda e Philips"]
        conversation = get_or_create_conversation(chaves, ana, chaves.owner)
        Message.objects.create(conversation=conversation, sender=ana,
                               content="Oi, Rita! As chaves têm a Philips pequena?")
        Message.objects.create(conversation=conversation, sender=chaves.owner,
                               content="Têm sim, da menor até a grande.")

        disputed = self._loan(items, users, "Marreta de 5 kg", "rita", "disputed", -10, 3, [
            ("lender", "O cabo voltou rachado."),
            ("borrower", "Já estava assim quando peguei."),
        ])
        Report.objects.create(reporter=marina, target_type=Report.TargetTypeChoices.LOAN, target_loan=disputed,
                              reason="O cabo voltou rachado.", description="O cabo voltou rachado.")

        for item in items.values():
            sync_item_availability(item)
