lucide.createIcons();
let chart;
let historico = [];
let dadosExportacaoCSV = []; 

// Atualiza a telinha preta quando muda a função
document.getElementById('funcao').addEventListener('change', function(e) {
    let val = e.target.value;
    document.getElementById('previewFuncao').innerText = val ? `f(x, y) = ${val}` : "f(x, y) = ...";
});

function toggleDarkMode() {
    document.documentElement.classList.toggle('dark');
    const isDark = document.documentElement.classList.contains('dark');
    document.getElementById('themeIcon').setAttribute('data-lucide', isDark ? 'sun' : 'moon');
    lucide.createIcons();
    if(chart) calcularEuler(); 
}

// Matemática da Solução Exata Analítica (Para comparar com Euler no Gráfico)
function calcularSolucaoExata(fStr, x, y0) {
    if (fStr === 'y') return y0 * Math.exp(x);
    if (fStr === '-y') return y0 * Math.exp(-x);
    if (fStr === 'sin(x)') return y0 + 1 - Math.cos(x);
    if (fStr === 'x + y') return (y0 + 1) * Math.exp(x) - x - 1;
    return 0;
}

function calcularEuler() {
    const inputF = document.getElementById('funcao').value;
    const inputY = parseFloat(document.getElementById('y0').value);
    const inputH = parseFloat(document.getElementById('stepH').value);
    const inputL = parseInt(document.getElementById('iterLimit').value);

    const fStr = inputF ? inputF : "y"; 
    const y0 = isNaN(inputY) ? 1 : inputY; 
    const h = isNaN(inputH) ? 0.1 : inputH; 
    const limit = isNaN(inputL) ? 50 : inputL; 

    let dadosX = [0];
    let dadosY_Euler = [y0];
    let dadosY_Exato = [y0]; 
    let rowsHTML = "";
    
    // Inicia os dados para o CSV
    dadosExportacaoCSV = [["Passo_n", "Tempo_x", "Valor_Euler_y", "Valor_Exato_y"]];
    dadosExportacaoCSV.push([0, 0, y0.toFixed(4), y0.toFixed(4)]);

    let currentX = 0;
    let currentY = y0;

    try {
        for (let n = 1; n <= limit; n++) {
            
            // Passo de Euler
            let derivada = math.evaluate(fStr, { x: currentX, y: currentY });
            currentY = currentY + (h * derivada);
            currentX = currentX + h;
            
            // Passo Exato (Analítico)
            let exatoY = calcularSolucaoExata(fStr, currentX, y0);

            dadosX.push(currentX.toFixed(2));
            dadosY_Euler.push(currentY.toFixed(4));
            dadosY_Exato.push(exatoY.toFixed(4));

            // Salva na matriz do CSV
            dadosExportacaoCSV.push([n, currentX.toFixed(4), currentY.toFixed(4), exatoY.toFixed(4)]);

            // Desenha a tabela visual (Limito a 30 pra interface não travar)
            if (n <= 30) {
                rowsHTML += `
                    <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td class="px-8 py-4 font-mono text-sm text-slate-500">${n.toString().padStart(4, '0')}</td>
                        <td class="px-8 py-4 font-bold">${currentX.toFixed(3)}s</td>
                        <td class="px-8 py-4 font-black text-emerald-600">${currentY.toFixed(4)}</td>
                        <td class="px-8 py-4">
                            <span class="bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-full text-[10px] font-black uppercase">Calculado</span>
                        </td>
                    </tr>
                `;
            }
        }
        
        // Logica Anti-Duplicata no Histórico
        const indexExistente = historico.findIndex(item => item.func === fStr && item.yInicial === y0 && item.passo === h && item.limite === limit);
        if (indexExistente !== -1) {
            historico.splice(indexExistente, 1);
        }
        historico.unshift({ func: fStr, yInicial: y0, passo: h, limite: limit });

        document.getElementById('tableBody').innerHTML = rowsHTML;
        
        // Manda os dados pro gráfico duplo!
        atualizarGrafico(dadosX, dadosY_Euler, dadosY_Exato);
        document.getElementById('previewFuncao').innerText = `f(x, y) = ${fStr}`;
        
    } catch (error) {
        alert("Erro no cálculo da fórmula.");
    }
}

function atualizarGrafico(labels, dataEuler, dataExata) {
    const ctx = document.getElementById('eulerChart').getContext('2d');
    const isDark = document.documentElement.classList.contains('dark');
    
    if (chart) chart.destroy();

    chart = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Aprox. Numérica (Euler)',
                    data: dataEuler,
                    borderColor: '#10b981',
                    borderWidth: 4,
                    tension: 0.4,
                    pointRadius: 4,
                    pointBackgroundColor: '#ffffff',
                    pointBorderColor: '#047857',
                    pointBorderWidth: 2,
                    pointHoverRadius: 7,
                    fill: false,
                    order: 1
                },
                {
                    label: 'Solução Exata Real',
                    data: dataExata,
                    borderColor: isDark ? '#64748b' : '#94a3b8',
                    borderWidth: 3,
                    borderDash: [5, 5],
                    tension: 0.4,
                    pointRadius: 0,
                    fill: true,
                    backgroundColor: 'rgba(16, 185, 129, 0.05)',
                    order: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: { mode: 'index', intersect: false },
            scales: {
                y: { grid: { color: isDark ? '#1e293b' : '#f1f5f9' }, ticks: { color: isDark ? '#94a3b8' : '#64748b', font: { weight: 'bold' } } },
                x: { grid: { display: false }, ticks: { color: isDark ? '#94a3b8' : '#64748b', font: { weight: 'bold' } } }
            },
            plugins: { 
                legend: { display: true, position: 'top', labels: { color: isDark ? '#cbd5e1' : '#334155', font: { weight: 'bold' } } }, 
                tooltip: { padding: 12, titleFont: { size: 14 } } 
            }
        }
    });
}

// ---- FUNÇÃO DE EXPORTAR CSV ----
function exportarCSV() {
    if (dadosExportacaoCSV.length === 0) {
        alert("Execute uma simulação primeiro para ter dados!");
        return;
    }

    let csvContent = dadosExportacaoCSV.map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", "Resultados_EulerSolve.csv");
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

// ---- HISTÓRICO E UI ----
function abrirHistorico() {
    document.getElementById('modalHistorico').classList.remove('hidden');
    atualizarListaHistorico();
}

function atualizarListaHistorico() {
    const lista = document.getElementById('listaHistorico');
    
    if (historico.length > 0) {
        lista.innerHTML = historico.map((item, index) => `
            <li class="group p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-emerald-500 transition-all flex justify-between items-center shadow-sm">
                
                <div onclick="carregarDoHistorico(${index})" class="cursor-pointer flex-1">
                    <span class="text-xs font-bold text-slate-400 block uppercase tracking-wider mb-1">Recente</span>
                    <span class="font-black text-emerald-600 dark:text-emerald-400 text-lg">f(x) = ${item.func}</span> 
                    <span class="font-bold text-slate-600 dark:text-slate-300 ml-2">| y(0) = ${item.yInicial} | h = ${item.passo} | iter = ${item.limite}</span>
                </div>
                
                <div class="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onclick="carregarDoHistorico(${index})" class="bg-emerald-100 hover:bg-emerald-200 text-emerald-700 font-bold px-3 py-1 rounded-lg transition-colors">Carregar</button>
                    <button onclick="excluirItemHistorico(${index})" title="Excluir" class="bg-red-100 hover:bg-red-200 text-red-600 p-2 rounded-lg transition-colors">
                        <i data-lucide="trash" class="w-4 h-4"></i>
                    </button>
                </div>
            </li>
        `).join('');
        lucide.createIcons(); 
    } else {
        lista.innerHTML = '<p class="text-slate-500 font-medium text-center py-6">O histórico está vazio.</p>';
    }
}

function excluirItemHistorico(index) {
    historico.splice(index, 1); 
    atualizarListaHistorico(); 
}

function limparHistoricoTudo() {
    if(confirm("Tem certeza que deseja apagar todo o histórico?")) {
        historico = []; 
        atualizarListaHistorico();
    }
}

function carregarDoHistorico(index) {
    const dados = historico[index];
    document.getElementById('funcao').value = dados.func;
    document.getElementById('y0').value = dados.yInicial;
    document.getElementById('stepH').value = dados.passo;
    document.getElementById('iterLimit').value = dados.limite;
    
    fecharModais();
    calcularEuler();
}

function abrirTeoria() { document.getElementById('modalTeoria').classList.remove('hidden'); }

function fecharModais() { 
    document.getElementById('modalHistorico').classList.add('hidden');
    document.getElementById('modalTeoria').classList.add('hidden');
}

function resetar() {
    document.getElementById('funcao').value = 'y'; 
    document.getElementById('y0').value = '';
    document.getElementById('stepH').value = '';
    document.getElementById('iterLimit').value = '';
    document.getElementById('previewFuncao').innerText = 'f(x, y) = y';
    calcularEuler(); 
}

// Inicia com um calculo basico pra tela não ficar em branco
window.onload = calcularEuler;