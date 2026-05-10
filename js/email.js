const SCRIPT_URL = import.meta.env.VITE_SCRIPT_URL;
const EMAIL_DESTINO = import.meta.env.VITE_EMAIL_DESTINO;

export function inicializarEmail() {}

export async function enviarEmail(tipo, data, total, resumo, pdfDoc, pdfNome) {
  const pdfBase64 = pdfDoc.output("datauristring").split(",")[1];
  const corpo = `Relatório ${tipo} - ${data}\n\nTotal de veículos: ${total}\n\n${resumo}\n\n---\nCAETANO BMW - Lavagem de carros/motos`;
  const payload = {
    destinatario: EMAIL_DESTINO,
    assunto: `CAETANO BMW - Relatório ${tipo} - ${data}`,
    corpo: corpo,
    pdf: pdfBase64,
    nome: pdfNome
  };
  const response = await fetch(SCRIPT_URL, {
    method: "POST",
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!result.sucesso) throw new Error(result.erro);
}