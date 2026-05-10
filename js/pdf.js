const azul = [0, 51, 153];
const azulMed = [0, 85, 204];
const cinza = [100, 100, 100];
const preto = [0, 0, 0];
const azulClaro = [232, 240, 255];
const largura = 182;

export function gerarPDF(registos, tipo) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  desenharCabecalho(doc, tipo);

  const colunas = ["#", "Matrícula", "Veículo", "Tipo de Lavagem"];
  const linhas = registos.map((r, i) => [i + 1, r.matricula, r.veiculo === "carro" ? "Carro" : "Moto", r.tipoLavagem]);

  doc.autoTable({
    head: [colunas], body: linhas, startY: 45,
    headStyles: { fillColor: azul, textColor: [255,255,255], fontStyle: "bold", fontSize: 10, halign: "center" },
    bodyStyles: { fontSize: 9, textColor: preto, halign: "center" },
    columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 50, fontStyle: "bold" }, 2: { cellWidth: 40 }, 3: { cellWidth: 80 } },
    alternateRowStyles: { fillColor: azulClaro },
    margin: { left: 14, right: 14 }
  });

  const finalY = doc.lastAutoTable.finalY + 8;
  desenharResumo(doc, registos, finalY);
  desenharRodape(doc);
  return doc;
}

export function gerarPDFMensal(diasResumos) {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF();

  const ano = diasResumos[0].data.substring(0, 4);
  const mes = diasResumos[0].data.substring(5, 7);
  const nomesMeses = ["Janeiro","Fevereiro","Março","Abril","Maio","Junho","Julho","Agosto","Setembro","Outubro","Novembro","Dezembro"];
  const tituloMes = `${nomesMeses[parseInt(mes) - 1]} ${ano}`;

  desenharCabecalho(doc, "Mensal", tituloMes);
  let cursorY = 45;

  diasResumos.forEach((dia, idx) => {
    if (cursorY > 250) { doc.addPage(); cursorY = 20; }

    doc.setFillColor(...azulMed);
    doc.rect(14, cursorY, largura, 9, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(11); doc.setFont("helvetica", "bold");
    doc.text(`Dia ${dia.dataFormatada}`, 18, cursorY + 6.5);
    doc.setFontSize(9); doc.setFont("helvetica", "normal");
    doc.text(`Total: ${dia.totais.total} veículos`, 160, cursorY + 6.5);
    cursorY += 11;

    const colunas = ["#", "Matrícula", "Veículo", "Tipo de Lavagem"];
    const linhas = dia.registos.map((r, i) => [i + 1, r.matricula, r.veiculo === "carro" ? "Carro" : "Moto", r.tipoLavagem]);

    doc.autoTable({
      head: [colunas], body: linhas, startY: cursorY,
      headStyles: { fillColor: azul, textColor: [255,255,255], fontStyle: "bold", fontSize: 9, halign: "center" },
      bodyStyles: { fontSize: 8.5, textColor: preto, halign: "center" },
      columnStyles: { 0: { cellWidth: 12 }, 1: { cellWidth: 50, fontStyle: "bold" }, 2: { cellWidth: 40 }, 3: { cellWidth: 80 } },
      alternateRowStyles: { fillColor: azulClaro },
      margin: { left: 14, right: 14 }
    });
    cursorY = doc.lastAutoTable.finalY + 3;

    const t = dia.totais;
    if (cursorY > 270) { doc.addPage(); cursorY = 20; }
    doc.setFillColor(...azulClaro);
    doc.rect(14, cursorY, largura, 8, "F");
    doc.setTextColor(...preto);
    doc.setFontSize(8.5); doc.setFont("helvetica", "normal");
    doc.text(`Simples: ${t.simples}  |  Oferta: ${t.oferta}  |  Completo: ${t.completo}  |  Serviço: ${t.servico}  |  Novo: ${t.novo}  |  Parque: ${t.parque}  |  BPS: ${t.bps}  |  Motos: ${t.motos}`, 16, cursorY + 5.5);
    cursorY += 14;
  });

  // Página final con resumen global
  doc.addPage();
  desenharCabecalho(doc, "Resumo Mensal", tituloMes);

  const g = diasResumos.reduce((acc, d) => {
    Object.keys(d.totais).forEach(k => acc[k] = (acc[k] || 0) + d.totais[k]);
    return acc;
  }, {});

  doc.autoTable({
    head: [["Data", "Simples", "Oferta", "Completo", "Serviço", "Novo", "Parque", "BPS", "Motos", "Total"]],
    body: diasResumos.map(d => [d.dataFormatada, d.totais.simples, d.totais.oferta, d.totais.completo, d.totais.servico, d.totais.novo, d.totais.parque, d.totais.bps, d.totais.motos, d.totais.total]),
    foot: [["TOTAL", g.simples, g.oferta, g.completo, g.servico, g.novo, g.parque, g.bps, g.motos, g.total]],
    startY: 45,
    headStyles: { fillColor: azul, textColor: [255,255,255], fontStyle: "bold", fontSize: 9, halign: "center" },
    bodyStyles: { fontSize: 9, halign: "center" },
    footStyles: { fillColor: azulMed, textColor: [255,255,255], fontStyle: "bold", fontSize: 10, halign: "center" },
    alternateRowStyles: { fillColor: azulClaro },
    margin: { left: 14, right: 14 }
  });

  const finalY = doc.lastAutoTable.finalY + 8;
  doc.setFillColor(...azul);
  doc.rect(14, finalY, largura, 12, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11); doc.setFont("helvetica", "bold");
  doc.text(`TOTAL DE VEÍCULOS NO MÊS: ${g.total}`, 18, finalY + 8);

  desenharRodape(doc);
  return doc;
}

function desenharCabecalho(doc, tipo, extra) {
  doc.setFillColor(...azul);
  doc.rect(0, 0, 210, 38, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(22); doc.setFont("helvetica", "bold");
  doc.text("CAETANO BMW", 14, 16);
  doc.setFontSize(11); doc.setFont("helvetica", "normal");
  doc.text("Lavagem de carros / motos", 14, 25);
  doc.setFontSize(9);
  doc.text(`Relatório: ${tipo}`, 14, 33);
  const dataFormatada = new Date().toLocaleDateString("pt-PT");
  doc.setTextColor(180, 200, 255); doc.setFontSize(9);
  doc.text(extra ? `Mês: ${extra}` : `Gerado em: ${dataFormatada}`, 145, 33);
}

function desenharResumo(doc, registos, finalY) {
  const t = {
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

  doc.setFillColor(...azulMed);
  doc.rect(14, finalY, largura, 10, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(10); doc.setFont("helvetica", "bold");
  doc.text("RESUMO", 18, finalY + 7);

  doc.setFillColor(...azulClaro);
  doc.rect(14, finalY + 10, largura, 26, "F");
  doc.setTextColor(...preto);
  doc.setFontSize(9.5); doc.setFont("helvetica", "normal");
  doc.text(`Simples: ${t.simples}`, 18, finalY + 19);
  doc.text(`Oferta: ${t.oferta}`, 60, finalY + 19);
  doc.text(`Completo: ${t.completo}`, 100, finalY + 19);
  doc.text(`Serviço: ${t.servico}`, 148, finalY + 19);
  doc.text(`Novo: ${t.novo}`, 18, finalY + 29);
  doc.text(`Parque: ${t.parque}`, 60, finalY + 29);
  doc.text(`BPS: ${t.bps}`, 100, finalY + 29);
  doc.text(`Motos: ${t.motos}`, 148, finalY + 29);

  doc.setFillColor(...azul);
  doc.rect(14, finalY + 36, largura, 12, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(11); doc.setFont("helvetica", "bold");
  doc.text(`TOTAL DE VEÍCULOS: ${t.total}`, 18, finalY + 44);
}

function desenharRodape(doc) {
  const totalPag = doc.internal.getNumberOfPages();
  const dataHoje = new Date().toLocaleDateString("pt-PT");
  for (let i = 1; i <= totalPag; i++) {
    doc.setPage(i);
    doc.setTextColor(...cinza);
    doc.setFontSize(8); doc.setFont("helvetica", "normal");
    doc.setDrawColor(...cinza);
    doc.line(14, 284, 196, 284);
    doc.text("CAETANO BMW - Lavagem de carros/motos", 14, 289);
    doc.text(`${dataHoje}  -  Página ${i}/${totalPag}`, 160, 289);
  }
}
