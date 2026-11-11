"use server";

import nodemailer from "nodemailer";
import { CONTACT_LIMIT, clientIp, lockedFor, registerHit } from "@/lib/rate-limit";
import { site } from "@/lib/site";

type Field = "nome" | "telefone" | "email" | "mensagem";

export type ContactState = {
  status: "idle" | "ok" | "error";
  message?: string;
  fieldErrors?: Partial<Record<Field, string>>;
  /** devolvidos em caso de erro: o React limpa o formulário depois de cada envio */
  values?: Partial<Record<Field, string>>;
};

const escape = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function sendContact(_prev: ContactState, formData: FormData): Promise<ContactState> {
  // honeypot: humanos não veem esse campo
  if (String(formData.get("empresa_site") ?? "")) return { status: "ok" };

  const nome = String(formData.get("nome") ?? "").trim().slice(0, 120);
  const telefone = String(formData.get("telefone") ?? "").trim().slice(0, 40);
  const email = String(formData.get("email") ?? "").trim().slice(0, 160);
  const mensagem = String(formData.get("mensagem") ?? "").trim().slice(0, 4000);

  const values = { nome, telefone, email, mensagem };
  const failMessage = "Não consegui enviar agora. Me chama no WhatsApp que eu respondo rapidinho!";

  const fieldErrors: ContactState["fieldErrors"] = {};
  if (nome.length < 2) fieldErrors.nome = "Conta pra gente seu nome.";
  if (telefone.replace(/\D/g, "").length < 10) fieldErrors.telefone = "Telefone com DDD, por favor.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) fieldErrors.email = "Esse e-mail não parece válido.";
  if (mensagem.length < 5) fieldErrors.mensagem = "Fala um pouco sobre o projeto.";
  if (Object.keys(fieldErrors).length) return { status: "error", fieldErrors, values };

  // limite de envios por visitante: o formulário não pode virar disparador de spam
  const ip = await clientIp();
  if (await lockedFor(CONTACT_LIMIT, ip)) {
    return { status: "error", message: "Muitas mensagens em pouco tempo. Me chama no WhatsApp ou tente de novo em alguns minutos.", values };
  }
  await registerHit(CONTACT_LIMIT, ip);

  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS } = process.env;
  if (!SMTP_HOST || !SMTP_USER || !SMTP_PASS) {
    console.error("[contato] SMTP não configurado, mensagem não enviada");
    return { status: "error", message: failMessage, values };
  }

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT ?? 465),
    secure: Number(SMTP_PORT ?? 465) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASS },
  });

  const zap = telefone.replace(/\D/g, "");
  try {
    await transport.sendMail({
      from: `"Site Roger.FPV" <${process.env.SMTP_FROM ?? SMTP_USER}>`,
      to: process.env.CONTACT_TO ?? site.email,
      replyTo: `"${nome.replace(/"/g, "")}" <${email}>`,
      subject: `Novo orçamento pelo site: ${nome}`,
      text: `Nome: ${nome}\nTelefone: ${telefone}\nE-mail: ${email}\n\n${mensagem}`,
      html: `
        <div style="font-family:Arial,sans-serif;max-width:560px">
          <h2 style="margin:0 0 16px">Novo pedido de orçamento</h2>
          <p><b>Nome:</b> ${escape(nome)}<br/>
          <b>Telefone:</b> <a href="https://wa.me/55${zap.replace(/^55/, "")}">${escape(telefone)}</a><br/>
          <b>E-mail:</b> <a href="mailto:${escape(email)}">${escape(email)}</a></p>
          <p style="white-space:pre-wrap;background:#f4f4f4;padding:16px;border-radius:8px">${escape(mensagem)}</p>
        </div>`,
    });
  } catch (err) {
    console.error("[contato] falha no envio", err);
    return { status: "error", message: failMessage, values };
  }

  return { status: "ok", message: "Mensagem recebida! Respondo em breve." };
}
