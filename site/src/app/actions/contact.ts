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

/**
 * E-mail do pedido de orçamento com o visual do site (preto + verde). Feito em tabelas e estilos inline
 * porque Gmail/Outlook ignoram CSS moderno. Botões levam direto ao WhatsApp e ao e-mail do cliente.
 */
function emailHtml(d: { nome: string; telefone: string; email: string; mensagem: string; quando: string }) {
  const zap = d.telefone.replace(/\D/g, "").replace(/^55/, "");
  const primeiroNome = d.nome.split(/\s+/)[0];
  const zapMsg = encodeURIComponent(`Olá ${primeiroNome}! Aqui é o Roger, da Roger FPV. Recebi seu pedido de orçamento pelo site.`);
  const linha = (rotulo: string, valor: string) => `
    <tr>
      <td style="padding:14px 0;border-bottom:1px solid #26272b;color:#8a8b90;font-size:13px;width:110px;vertical-align:top">${rotulo}</td>
      <td style="padding:14px 0;border-bottom:1px solid #26272b;color:#f4f4f1;font-size:15px;font-weight:600">${valor}</td>
    </tr>`;

  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="dark"><title>Novo pedido de orçamento</title></head>
<body style="margin:0;padding:0;background:#070708">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#070708;padding:32px 12px;font-family:Inter,Segoe UI,Helvetica,Arial,sans-serif">
  <tr><td align="center">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
      <tr><td style="padding:0 4px 20px">
        <span style="font-size:26px;font-weight:900;letter-spacing:-1px;color:#f4f4f1">ROGER</span>
        <span style="font-size:15px;font-weight:900;color:#c6ff1f">&nbsp;FPV</span>
      </td></tr>
      <tr><td style="background:#111214;border:1px solid #26272b;border-radius:16px;overflow:hidden">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
          <tr><td style="background:#c6ff1f;padding:22px 28px">
            <p style="margin:0;font-size:12px;font-weight:700;letter-spacing:2px;text-transform:uppercase;color:#1a1f05">Pedido de orçamento</p>
            <p style="margin:6px 0 0;font-size:24px;font-weight:900;letter-spacing:-0.5px;color:#000">${escape(d.nome)} quer tirar um projeto do chão</p>
          </td></tr>
          <tr><td style="padding:8px 28px 4px">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
              ${linha("Nome", escape(d.nome))}
              ${linha("WhatsApp", `<a href="https://wa.me/55${zap}" style="color:#c6ff1f;text-decoration:none">${escape(d.telefone)}</a>`)}
              ${linha("E-mail", `<a href="mailto:${escape(d.email)}" style="color:#c6ff1f;text-decoration:none">${escape(d.email)}</a>`)}
              ${linha("Recebido", escape(d.quando))}
            </table>
          </td></tr>
          <tr><td style="padding:20px 28px 6px">
            <p style="margin:0 0 10px;color:#8a8b90;font-size:13px">Mensagem</p>
            <div style="background:#0a0a0b;border:1px solid #26272b;border-left:3px solid #c6ff1f;border-radius:10px;padding:16px 18px;color:#e6e6e2;font-size:15px;line-height:1.6;white-space:pre-wrap">${escape(d.mensagem)}</div>
          </td></tr>
          <tr><td style="padding:22px 28px 28px">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              <td style="background:#c6ff1f;border-radius:999px">
                <a href="https://wa.me/55${zap}?text=${zapMsg}" style="display:inline-block;padding:13px 22px;font-size:14px;font-weight:700;color:#000;text-decoration:none">Responder no WhatsApp</a>
              </td>
              <td style="width:10px"></td>
              <td style="border:1px solid #3a3b40;border-radius:999px">
                <a href="mailto:${escape(d.email)}?subject=${encodeURIComponent("Seu orçamento com a Roger FPV")}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:600;color:#f4f4f1;text-decoration:none">Responder por e-mail</a>
              </td>
            </tr></table>
          </td></tr>
        </table>
      </td></tr>
      <tr><td style="padding:18px 4px 0;color:#5c5d62;font-size:12px;line-height:1.5">
        Enviado pelo formulário do site rogerfpv.com.br. Responder este e-mail vai direto para ${escape(d.email)}.
      </td></tr>
    </table>
  </td></tr>
</table>
</body></html>`;
}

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

  // CONTACT_TO aceita vários e-mails separados por vírgula (ficam só na hospedagem, fora do código)
  const to = (process.env.CONTACT_TO ?? site.email)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const quando = new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "America/Porto_Velho",
  }).format(new Date());

  try {
    await transport.sendMail({
      from: `"Site Roger FPV" <${process.env.SMTP_FROM ?? SMTP_USER}>`,
      to,
      replyTo: `"${nome.replace(/"/g, "")}" <${email}>`,
      subject: `Novo orçamento pelo site: ${nome}`,
      text: `Novo pedido de orçamento (${quando})\n\nNome: ${nome}\nTelefone: ${telefone}\nE-mail: ${email}\n\nMensagem:\n${mensagem}`,
      html: emailHtml({ nome, telefone, email, mensagem, quando }),
    });
  } catch (err) {
    console.error("[contato] falha no envio", err);
    return { status: "error", message: failMessage, values };
  }

  return { status: "ok", message: "Mensagem recebida! Respondo em breve." };
}
