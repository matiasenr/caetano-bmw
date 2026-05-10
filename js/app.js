import { db } from "./firebase.js";
import { gerarPDF, gerarPDFMensal } from "./pdf.js";
import { inicializarEmail, enviarEmail } from "./email.js";
import {
  collection, addDoc, onSnapshot, query, orderBy,
  deleteDoc, doc, getDocs, setDoc
} from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

inicializarEmail();

const hoje = new Date().toISOString().split("T")[0];
const colecaoDia = collection(db, `registos_${hoje}`);

export function carregarRegistos(callback) {
  const q = query(colecaoDia, orderBy("timestamp", "asc"));
  return onSnapshot(q, (snapshot) => {
    const registos = [];
    snapshot.forEach((d) => registos.push({ id: d.id, ...d.data() }));
    callback(registos);
  });
}

export async function adicionarRegisto(matricula, veiculo, tipoLavagem) {
  await addDoc(colecaoDia, {
    matricula: matricula.toUpperCase(),
    veiculo,
    tipoLavagem,
    timestamp: new Date().getTime()
  });
}

export async function eliminarRegisto(id) {
  await deleteDoc(doc(db, `registos_${hoje}`, id));
}

function calcularTotais(registos) {
  return {
    simples:  registos.filter(r => r.tipoLavagem === "Simples").length,
    oferta:   registos.filter(r => r.tipoLavagem === "Oferta").length,
    completo: registos.filter(r => r.tipoLavagem === "Completo").length,
    servico:  registos.filter(r => r.tipoLavagem === "Serviço").length,
    novo:     registos.filter(r => r.tipoLavagem === "Novo").length,
    parque:   registos.filter(r => r.tipoLavagem === "Parque").length,
    bps:      registos.filter(r => r.tipoLavagem === "BPS").length,
    motos:    registos.filter(r => r.veiculo === "moto").length,
    total:    registos.length
  };
}

export async function fecharDia() {
  const snapshot = await getDocs(colecaoDia);
  const registos = [];
  snapshot.forEach((d) => registos.push({ id: d.id, ...d.data() }));

  if (registos.length === 0) return { sucesso: false, mensagem: "Não há registos para hoje!" };

  const t = calcularTotais(registos);
  const resumo = `Simples: ${t.simples} | Oferta: ${t.oferta} | Completo: ${t.completo} | Serviço: ${t.servico} | Novo: ${t.novo} | Parque: ${t.parque} | BPS: ${t.bps} | Motos: ${t.motos}`;
  const data = new Date().toLocaleDateString("pt-PT");
  const pdfNome = `CAETANO_BMW_${data.replace(/\//g, "-")}.pdf`;

  const pdf = gerarPDF(registos, "Diário");
  await enviarEmail("Diário", data, t.total, resumo, pdf, pdfNome);
  pdf.save(pdfNome);

  // Guardar resumen mensual
  const ano = new Date().getFullYear();
  const mes = String(new Date().getMonth() + 1).padStart(2, "0");
  await setDoc(doc(db, `resumos_${ano}-${mes}`, hoje), {
    data: hoje,
    dataFormatada: data,
    registos: registos.map(r => ({
      matricula: r.matricula,
      veiculo: r.veiculo,
      tipoLavagem: r.tipoLavagem,
      timestamp: r.timestamp
    })),
    totais: t
  });

  // Limpar día
  const deletePromises = registos.map(r => deleteDoc(doc(db, `registos_${hoje}`, r.id)));
  await Promise.all(deletePromises);

  return { sucesso: true };
}

export async function fecharMes() {
  const ano = new Date().getFullYear();
  const mes = String(new Date().getMonth() + 1).padStart(2, "0");
  const colecaoResumos = collection(db, `resumos_${ano}-${mes}`);
  const snapshot = await getDocs(colecaoResumos);

  if (snapshot.empty) return { sucesso: false, mensagem: "Não há dias fechados para este mês!" };

  const diasResumos = [];
  snapshot.forEach((d) => diasResumos.push(d.data()));
  diasResumos.sort((a, b) => a.data.localeCompare(b.data));

  let todosRegistos = [];
  diasResumos.forEach(dia => { todosRegistos = todosRegistos.concat(dia.registos); });

  const t = calcularTotais(todosRegistos);
  const resumo = `Simples: ${t.simples} | Oferta: ${t.oferta} | Completo: ${t.completo} | Serviço: ${t.servico} | Novo: ${t.novo} | Parque: ${t.parque} | BPS: ${t.bps} | Motos: ${t.motos}`;
  const data = new Date().toLocaleDateString("pt-PT");
  const pdfNome = `CAETANO_BMW_Mensal_${ano}-${mes}.pdf`;

  const pdf = gerarPDFMensal(diasResumos);
  await enviarEmail("Mensal", data, t.total, resumo, pdf, pdfNome);
  pdf.save(pdfNome);

  // Limpar el mes (archivar = borrar resúmenes para empezar mes nuevo)
  const deletePromises = [];
  snapshot.forEach((d) => deletePromises.push(deleteDoc(doc(db, `resumos_${ano}-${mes}`, d.id))));
  await Promise.all(deletePromises);

  return { sucesso: true };
}
