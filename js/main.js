import { carregarRegistos, adicionarRegisto, eliminarRegisto, fecharDia, fecharMes } from "./app.js";
import { gerarPDF } from "./pdf.js";

let veiculoSelecionado = "carro";
let tipoLavagemSelecionado = null;
let registosAtuais = [];

const tiposCarro = ["Simples", "Oferta", "Completo", "Serviço", "Novo", "Parque", "BPS"];
const tiposMoto = ["Lavagem"];

document.addEventListener("DOMContentLoaded", () => {
  atualizarData();
  renderTiposLavagem();
  carregarRegistos((registos) => {
    registosAtuais = registos;
    atualizarTabela(registos);
  });
});

function atualizarData() {
  const el = document.getElementById("headerData");
  el.textContent = new Date().toLocaleDateString("pt-PT", {
    weekday: "long", year: "numeric", month: "long", day: "numeric"
  });
}

function renderTiposLavagem() {
  const tipos = veiculoSelecionado === "carro" ? tiposCarro : tiposMoto;
  const container = document.getElementById("lavagem-tipos");
  tipoLavagemSelecionado = null;
  container.innerHTML = "";
  tipos.forEach(tipo => {
    const btn = document.createElement("button");
    btn.className = "lavagem-btn";
    btn.textContent = tipo;
    btn.addEventListener("click", () => selecionarTipo(tipo, btn));
    container.appendChild(btn);
  });
}

window.selecionarVeiculo = function(veiculo) {
  veiculoSelecionado = veiculo;
  document.getElementById("btnCarro").className = veiculo === "carro" ? "veiculo-btn active-carro" : "veiculo-btn";
  document.getElementById("btnMoto").className = veiculo === "moto" ? "veiculo-btn active-moto" : "veiculo-btn";
  renderTiposLavagem();
};

function selecionarTipo(tipo, btn) {
  tipoLavagemSelecionado = tipo;
  document.querySelectorAll(".lavagem-btn").forEach(b => b.classList.remove("selecionado"));
  btn.classList.add("selecionado");
}

window.registar = async function() {
  const matricula = document.getElementById("matricula").value.trim();
  const erro = document.getElementById("erro");
  if (!matricula) { erro.textContent = "Por favor insira a matrícula."; return; }
  if (!tipoLavagemSelecionado) { erro.textContent = "Por favor selecione o tipo de lavagem."; return; }
  erro.textContent = "";
  try {
    await adicionarRegisto(matricula, veiculoSelecionado, tipoLavagemSelecionado);
    document.getElementById("matricula").value = "";
    tipoLavagemSelecionado = null;
    document.querySelectorAll(".lavagem-btn").forEach(b => b.classList.remove("selecionado"));
    mostrarToast("✅ Veículo registado com sucesso!");
  } catch (e) {
    console.error(e);
    erro.textContent = "Erro ao registar. Tente novamente.";
  }
};

function atualizarTabela(registos) {
  const tbody = document.getElementById("tabelaBody");
  const tabela = document.getElementById("tabela");
  const vazio = document.getElementById("vazio");
  const count = document.getElementById("listaCount");

  count.textContent = `${registos.length} veículo${registos.length !== 1 ? "s" : ""}`;
  tabela.style.display = registos.length === 0 ? "none" : "table";
  vazio.style.display = registos.length === 0 ? "block" : "none";

  tbody.innerHTML = "";
  registos.forEach((r, i) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="td-num">${i + 1}</td>
      <td><span class="matricula">${r.matricula}</span></td>
      <td><span class="badge badge-${r.veiculo}">${r.veiculo === "carro" ? "🚗 Carro" : "🏍️ Moto"}</span></td>
      <td><span class="badge">${r.tipoLavagem}</span></td>
      <td><button class="btn-del" data-id="${r.id}">🗑️</button></td>
    `;
    tr.querySelector(".btn-del").addEventListener("click", () => eliminar(r.id));
    tbody.appendChild(tr);
  });

  atualizarContadores(registos);
}

function atualizarContadores(registos) {
  document.getElementById("cntSimples").textContent  = registos.filter(r => r.tipoLavagem === "Simples").length;
  document.getElementById("cntOferta").textContent   = registos.filter(r => r.tipoLavagem === "Oferta").length;
  document.getElementById("cntCompleto").textContent = registos.filter(r => r.tipoLavagem === "Completo").length;
  document.getElementById("cntServico").textContent  = registos.filter(r => r.tipoLavagem === "Serviço").length;
  document.getElementById("cntNovo").textContent     = registos.filter(r => r.tipoLavagem === "Novo").length;
  document.getElementById("cntParque").textContent   = registos.filter(r => r.tipoLavagem === "Parque").length;
  document.getElementById("cntBPS").textContent      = registos.filter(r => r.tipoLavagem === "BPS").length;
  document.getElementById("cntMotos").textContent    = registos.filter(r => r.veiculo === "moto").length;
  document.getElementById("cntTotal").textContent    = registos.length;
}

async function eliminar(id) {
  if (confirm("Tem certeza que deseja eliminar este registo?")) {
    try {
      await eliminarRegisto(id);
      mostrarToast("🗑️ Registo eliminado!");
    } catch (e) { console.error(e); mostrarToast("❌ Erro ao eliminar!"); }
  }
}

window.baixarPDF = function() {
  if (registosAtuais.length === 0) { mostrarToast("⚠️ Não há registos para gerar PDF!"); return; }
  mostrarToast("📄 A gerar PDF...");
  const pdf = gerarPDF(registosAtuais, "Diário");
  const data = new Date().toLocaleDateString("pt-PT").replace(/\//g, "-");
  pdf.save(`CAETANO_BMW_${data}.pdf`);
};

window.fecharDiaApp = async function() {
  if (!confirm("Fechar o dia e enviar email com o relatório?")) return;
  mostrarToast("⏳ A processar...");
  try {
    const r = await fecharDia();
    mostrarToast(r.sucesso ? "✅ Dia fechado! PDF enviado por email." : "⚠️ " + r.mensagem);
  } catch (e) { console.error(e); mostrarToast("❌ Erro ao fechar o dia!"); }
};

window.fecharMesApp = async function() {
  if (!confirm("Fechar o mês e enviar email com o relatório mensal?")) return;
  mostrarToast("⏳ A processar...");
  try {
    const r = await fecharMes();
    mostrarToast(r.sucesso ? "✅ Mês fechado! PDF enviado por email." : "⚠️ " + r.mensagem);
  } catch (e) { console.error(e); mostrarToast("❌ Erro ao fechar o mês!"); }
};

function mostrarToast(mensagem) {
  const toast = document.getElementById("toast");
  toast.textContent = mensagem;
  toast.classList.add("show");
  setTimeout(() => toast.classList.remove("show"), 3000);
}
