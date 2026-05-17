lucide.createIcons();
let chart;
let historico = [];
let dadosExportacaoCSV = []; 

// ---- SISTEMA DE LOCAL STORAGE ----
function salvarDadosNoNavegador() {
    const dados = {
        func: document.getElementById('funcao').value,
        y0: document.getElementById('y0').value,
        h: document.getElementById('stepH').value,
        lim: document.getElementById('iterLimit').value,
        hist: historico
    };
    localStorage.setItem('eulerAppData', JSON.stringify(dados));
}

function carregarDadosDoNavegador() {
    const temaSalvo = localStorage.getItem('eulerTheme');
    if (temaSalvo === 'dark') {
        document.documentElement.classList.add('dark');
        document.getElementById('themeIcon').setAttribute('data-lucide', 'sun');
    } else {
        document.documentElement.classList.remove('dark');
        document.getElementById('themeIcon').setAttribute('data-lucide', 'moon');
    }
    lucide.createIcons();

    const dadosSalvos = localStorage.getItem('eulerAppData');
    if (dadosSalvos) {
        const dados = JSON.parse(dadosSalvos);
        document.getElementById('funcao').value = dados.func || 'x + y'; // Começa com o Exemplo do Slide
        document.getElementById('y0').value = dados.y0 || '1';
        document.getElementById('stepH').value = dados.h || '0.1';
        document.getElementById('iterLimit').value = dados.lim || '3';
        historico = dados.hist || [];
    } else {
        // Se for a primeira vez que abre o site, carrega os dados do Slide 6
        document.getElementById('funcao').value = 'x + y';
        document.getElementById('y0').value = '1';
        document.getElementById('stepH').value = '0.1';
        document.getElementById('iterLimit').value = '3';
    }
}
// -----------------------------------------------

document.getElementById('funcao').addEventListener('change', function(e) {
    let val = e.target.value;
    document.getElementById('previewFuncao').innerText = val ? `f(x, y) = ${val}` : "f(x, y) = ...";
});

function toggleDarkMode() {
    document.documentElement.classList.toggle('dark');
    const isDark = document.documentElement.classList.contains('dark');
    document.getElementById('themeIcon').setAttribute('data-lucide', isDark ? 'sun' : 'moon');
    lucide.createIcons();
    
    localStorage.setItem('eulerTheme', isDark ? 'dark' : 'light');
    if(chart) calcularEuler(); 
}

function calcularSolucaoExata(fStr, x, y0) {
    if (fStr === 'y') return y0 * Math.exp(x);
    if (fStr === '-y') return y0 * Math.exp(-x);
    if (fStr === 'sin(x)') return y0 + 1 - Math.cos(x);
    // Formula Exata do Slide 6: y = 2e^x - x - 1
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
    const limit = isNaN(inputL) ? 10 : inputL; 

    let dadosX = [];
    let dadosY_Euler = [];
    let dadosY_Exato = []; 
    let rowsHTML = "";
    
    dadosExportacaoCSV = [["Passo (n)", "x_n", "y_Euler", "Derivada_f(x,y)", "y_Exato", "Erro_Absoluto"]];

    let currentX = 0;
    let currentY = y0;

    try {
        // O loop agora começa do 0 para igualar a tabela do Slide 6
        for (let n = 0; n <= limit; n++) {
            
            // 1. Calcula o valor exato naquele ponto
            let exatoY = calcularSolucaoExata(fStr, currentX, y0);
            
            // 2. Calcula a Derivada f(x,y) naquele ponto (Como no slide)
            let derivada = math.evaluate(fStr, { x: currentX, y: currentY });
            
            // 3. Calcula o Erro (Slide 5)
            let erroAbsoluto = Math.abs(exatoY - currentY);

            // Armazena para o gráfico e CSV
            dadosX.push(currentX.toFixed(2));
            dadosY_Euler.push(currentY.toFixed(4));
            dadosY_Exato.push(exatoY.toFixed(4));
            dadosExportacaoCSV.push([n, currentX.toFixed(4), currentY.toFixed(4), derivada.toFixed(4), exatoY.toFixed(4), erroAbsoluto.toFixed(6)]);

            // Desenha a linha na Tabela HTML
            if (n <= 30) {
                rowsHTML += `
                    <tr class="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td class="px-6 py-4 font-mono text-slate-500">${n}</td>
                        <td class="px-6 py-4 font-bold">${currentX.toFixed(2)}</td>
                        <td class="px-6 py-4 font-black text-slate-800 dark:text-white">${currentY.toFixed(4)}</td>
                        <td class="px-6 py-4 font-bold text-emerald-600">${derivada.toFixed(4)}</td>
                        <td class="px-6 py-4 font-bold text-red-500">${erroAbsoluto.toFixed(4)}</td>
                    </tr>
                `;
            }

            // 4. Prepara o próximo passo de Euler: y_n+1 = y_n + h * f(x,y)
            currentY = currentY + (h * derivada);
            currentX = currentX + h;
        }
        
        const indexExistente = historico.findIndex(item => item.func === fStr && item.yInicial === y0 && item.passo === h && item.limite === limit);
        if (indexExistente !== -1) historico.splice(indexExistente, 1);
        historico.unshift({ func: fStr, yInicial: y0, passo: h, limite: limit });

        document.getElementById('tableBody').innerHTML = rowsHTML;
        atualizarGrafico(dadosX, dadosY_Euler, dadosY_Exato);
        document.getElementById('previewFuncao').innerText = `f(x, y) = ${fStr}`;
        
        salvarDadosNoNavegador();
        
    } catch (error) {
        alert("Erro no cálculo numérico da equação.");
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

function exportarCSV() {
    if (dadosExportacaoCSV.length === 0) { alert("Execute uma simulação primeiro!"); return; }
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

function abrirHistorico() {
    document.getElementById('modalHistorico').classList.remove('hidden');
    atualizarListaHistorico();
}

function atualizarListaHistorico() {
    const lista = document.getElementById('listaHistorico');
    if (historico.length > 0) {
        lista.innerHTML = historico.map((item, index) => `
            <li class="p-4 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center shadow-sm">
                <div onclick="carregarDoHistorico(${index})" class="cursor-pointer">
                    <span class="text-xs font-bold text-slate-400 block uppercase tracking-wider mb-1">Recente</span>
                    <span class="font-black text-emerald-600 dark:text-emerald-400 text-lg">f(x) = ${item.func}</span> 
                    <span class="font-bold text-slate-600 dark:text-slate-300 ml-2">| y(0)=${item.yInicial} | h=${item.passo} | N=${item.limite}</span>
                </div>
                <div class="flex gap-2">
                    <button onclick="carregarDoHistorico(${index})" class="bg-emerald-100 text-emerald-700 font-bold px-3 py-1 rounded-lg">Carregar</button>
                    <button onclick="excluirItemHistorico(${index})" class="bg-red-100 text-red-600 p-2 rounded-lg"><i data-lucide="trash" class="w-4 h-4"></i></button>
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
    salvarDadosNoNavegador();
    atualizarListaHistorico(); 
}

function limparHistoricoTudo() {
    if(confirm("Apagar todo o histórico?")) {
        historico = []; 
        salvarDadosNoNavegador();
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

window.onload = () => {
    carregarDadosDoNavegador(); 
    document.getElementById('previewFuncao').innerText = `f(x, y) = ${document.getElementById('funcao').value}`;
    calcularEuler(); 
};