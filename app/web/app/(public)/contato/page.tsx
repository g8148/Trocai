"use client"

import Link from "next/link"
import { useState } from "react"
import { Send, Mail, MessageSquare } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { fieldClasses } from "@/components/ui/input"
import { cn } from "@/lib/utils"

const CONTACT_EMAIL = "help.trocai@gmail.com"

export default function ContatoPage() {
  const [nome, setNome] = useState("")
  const [email, setEmail] = useState("")
  const [assunto, setAssunto] = useState("")
  const [mensagem, setMensagem] = useState("")

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const body = `Nome: ${nome}\nEmail: ${email}\n\n${mensagem}`
    const mailto = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(assunto)}&body=${encodeURIComponent(body)}`
    window.location.href = mailto
  }

  const filled = nome && email && assunto && mensagem

  return (
    <div className="pt-8 pb-16">
      <div className="mx-auto max-w-2xl px-4 lg:px-0">
        {/* Hero */}
        <div className="mb-8 space-y-3 pt-4">
          <div className="inline-flex items-center gap-2 rounded-full bg-brand-soft px-3 py-1">
            <MessageSquare className="size-4 text-brand" aria-hidden />
            <span className="text-sm font-semibold text-brand">
              Fale com a equipe
            </span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-ink lg:text-4xl">
            Tem alguma dúvida
            <br />
            ou sugestão?
          </h1>
          <p className="text-ink-2">
            Preencha o formulário e abriremos um e-mail para você enviar direto.
          </p>
        </div>

        {/* Card do formulário */}
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-xl border border-line bg-paper p-6 lg:p-8"
        >
          {/* Nome + Email */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <label
                className="text-base font-semibold text-ink"
                htmlFor="nome"
              >
                Nome
              </label>
              <input
                id="nome"
                type="text"
                required
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Seu nome completo"
                className={cn(fieldClasses, "h-14")}
              />
            </div>
            <div className="space-y-1.5">
              <label
                className="text-base font-semibold text-ink"
                htmlFor="email"
              >
                E-mail
              </label>
              <input
                id="email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className={cn(fieldClasses, "h-14")}
              />
            </div>
          </div>

          {/* Assunto */}
          <div className="space-y-1.5">
            <label
              className="text-base font-semibold text-ink"
              htmlFor="assunto"
            >
              Assunto
            </label>
            <input
              id="assunto"
              type="text"
              required
              value={assunto}
              onChange={(e) => setAssunto(e.target.value)}
              placeholder="Sobre o que você quer falar?"
              className={cn(fieldClasses, "h-14")}
            />
          </div>

          {/* Mensagem */}
          <div className="space-y-1.5">
            <label
              className="text-base font-semibold text-ink"
              htmlFor="mensagem"
            >
              Mensagem
            </label>
            <textarea
              id="mensagem"
              required
              rows={5}
              value={mensagem}
              onChange={(e) => setMensagem(e.target.value)}
              placeholder="Descreva sua dúvida ou sugestão..."
              className={cn(fieldClasses, "min-h-32 resize-none py-3")}
            />
          </div>

          <button
            type="submit"
            disabled={!filled}
            className={cn(buttonVariants({ size: "lg" }), "w-full")}
          >
            <Send aria-hidden />
            Abrir no e-mail
          </button>
        </form>

        {/* Contato direto */}
        <div className="mt-6 flex items-center justify-center gap-2 text-sm text-ink-2">
          <Mail className="size-4 shrink-0" aria-hidden />
          <span>Ou escreva diretamente para</span>
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="font-medium text-ink underline-offset-2 hover:underline"
          >
            {CONTACT_EMAIL}
          </a>
        </div>
      </div>
    </div>
  )
}
