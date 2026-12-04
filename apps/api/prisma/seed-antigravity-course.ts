import { PrismaClient, ContentType } from '@prisma/client';

const prisma = new PrismaClient();

const COURSE_TITLE = 'Google Antigravity: Engenharia Agêntica na Prática';

async function main() {
    const force = process.argv.includes('--force');

    const category = await prisma.category.upsert({
        where: { name: 'Tecnologia' },
        update: {},
        create: { name: 'Tecnologia', icon: 'LucideCpu' },
    });

    const instructor = await prisma.user.findFirst({
        where: {
            role: { in: ['INSTRUCTOR', 'ADMIN', 'SUPER_ADMIN'] },
        },
        orderBy: { createdAt: 'asc' },
    });

    if (!instructor) {
        throw new Error(
            'Nenhum instrutor ou administrador encontrado. Execute o seed principal primeiro (npm run db:seed).'
        );
    }

    const existing = await prisma.course.findFirst({
        where: { title: COURSE_TITLE },
    });

    if (existing) {
        if (!force) {
            if (existing.thumbnail !== '/public/antigravity-course-cover.jpg') {
                await prisma.course.update({
                    where: { id: existing.id },
                    data: { thumbnail: '/public/antigravity-course-cover.jpg' },
                });
                console.log(`Capa do curso "${COURSE_TITLE}" atualizada (id: ${existing.id}).`);
            } else {
                console.log(`Curso "${COURSE_TITLE}" já existe (id: ${existing.id}). Use --force para recriar.`);
            }
            return;
        }
        await prisma.course.delete({ where: { id: existing.id } });
        console.log(`Curso anterior "${COURSE_TITLE}" removido (--force).`);
    }

    const course = await prisma.course.create({
        data: {
            title: COURSE_TITLE,
            description:
                'Aprenda os fundamentos da engenharia agêntica e domine os Slash Commands do Google Antigravity 2.0 com prompts interativos prontos para testar direto no aplicativo.',
            thumbnail: '/public/antigravity-course-cover.jpg',
            isPublished: true,
            isGlobal: true,
            categoryId: category.id,
            instructorId: instructor.id,
            modules: {
                create: [
                    {
                        title: 'Módulo 1 — Fundamentos de Engenharia com IA',
                        order: 1,
                        lessons: {
                            create: [
                                {
                                    title: '1.1 O que é o Google Antigravity e o Antigravity 2.0',
                                    order: 1,
                                    contentType: ContentType.PDF,
                                    duration: 300,
                                    description: [
                                        'O Google Antigravity é uma plataforma de desenvolvimento orientada por agentes de IA. Você pode usá-lo no Antigravity 2.0 (App desktop), no Antigravity CLI (terminal) ou em extensões de IDE.',
                                        '',
                                        'Diferente de um chat comum, o agente consegue ler arquivos do seu projeto, planejar mudanças, executar comandos, abrir um navegador para validar a interface e coordenar múltiplos subagentes.',
                                        '',
                                        'Teste seu primeiro comando no Antigravity 2.0 clicando no botão abaixo:',
                                        '```prompt',
                                        '/antigravity-guide Quais são as principais diferenças entre o Antigravity App, o CLI e as extensões de IDE?',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '1.2 Prompting e Instruções Claras',
                                    order: 2,
                                    contentType: ContentType.PDF,
                                    duration: 420,
                                    description: [
                                        'Desenvolvimento agêntico eficaz começa na forma como você enquadra o problema. Pedidos vagos ("faça um site bonito") geram retrabalho; especificações com objetivo, restrições e critérios de verificação geram código confiável.',
                                        '',
                                        'Regra prática para qualquer prompt:',
                                        '• Objetivo claro: o que deve ser construído ou corrigido.',
                                        '• Contexto e restrições: stack, arquivos envolvidos e o que não alterar.',
                                        '• Critério de pronto: como o agente deve testar ou provar que funcionou.',
                                        '',
                                        'Experimente comparar um pedido estruturado:',
                                        '```prompt',
                                        '/plan Crie uma página de checklist de estudos em HTML/CSS/JS puro com persistência em localStorage, tema claro/escuro e testes de validação.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '1.3 Janela de Contexto, Tokens e Higiene de Sessão',
                                    order: 3,
                                    contentType: ContentType.PDF,
                                    duration: 360,
                                    description: [
                                        'Todo modelo trabalha dentro de uma janela de contexto medida em tokens. Quando uma conversa acumula logs longos, tentativas antigas e arquivos irrelevantes, a atenção do modelo se dispersa.',
                                        '',
                                        'Boas práticas de higiene de contexto no Antigravity:',
                                        '• Use /btw para fazer perguntas paralelas sem poluir o histórico principal.',
                                        '• Use /compact quando a tarefa mudar de fase, mantendo apenas as descobertas essenciais.',
                                        '• Comece uma nova conversa (/clear) ao trocar de assunto.',
                                        '',
                                        'Teste o /compact com foco preservado:',
                                        '```prompt',
                                        '/compact Mantenha apenas as decisões de arquitetura e agora escreva os testes unitários do módulo principal.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '1.4 Como Agentes Funcionam e Verificação com Guardrails',
                                    order: 4,
                                    contentType: ContentType.PDF,
                                    duration: 420,
                                    description: [
                                        'Agentes operam em ciclo contínuo: planejam, chamam ferramentas (leitura de código, terminal, MCP, navegador), observam o resultado e corrigem desvios.',
                                        '',
                                        'Para trabalhar com segurança, combine:',
                                        '• Testes automatizados (build, lint, unit tests).',
                                        '• Verificação visual no navegador (/browser).',
                                        '• Permissões, sandbox de terminal e revisão humana antes de ações destrutivas.',
                                    ].join('\n'),
                                },
                                {
                                    title: '1.5 Mini Teste — Fundamentos de Engenharia Agêntica',
                                    order: 5,
                                    contentType: ContentType.QUIZ,
                                    duration: 300,
                                    description: 'Valide seu entendimento sobre prompting, janela de contexto e verificação.',
                                    quizzes: {
                                        create: {
                                            title: 'Mini Teste: Fundamentos',
                                            description: 'Responda às questões para fixar os conceitos do Módulo 1.',
                                            questions: {
                                                create: [
                                                    {
                                                        text: 'Qual comando permite fazer uma pergunta paralela sem interromper o agente nem poluir o histórico da tarefa principal?',
                                                        explanation: 'O /btw abre um fork somente leitura da conversa para responder dúvidas rápidas sem sujar o contexto principal.',
                                                        order: 1,
                                                        options: {
                                                            create: [
                                                                { text: '/btw', isCorrect: true },
                                                                { text: '/swarm', isCorrect: false },
                                                                { text: '/schedule', isCorrect: false },
                                                                { text: '/goal', isCorrect: false },
                                                            ],
                                                        },
                                                    },
                                                    {
                                                        text: 'Por que devemos evitar sessões gigantescas cheias de logs irrelevantes?',
                                                        explanation: 'O excesso de tokens irrelevantes dilui o foco do modelo na janela de contexto e reduz a qualidade das respostas.',
                                                        order: 2,
                                                        options: {
                                                            create: [
                                                                { text: 'Porque o excesso de contexto dilui a atenção do modelo e piora a precisão', isCorrect: true },
                                                                { text: 'Porque o Antigravity apaga o projeto automaticamente', isCorrect: false },
                                                                { text: 'Porque impede o uso de HTML no projeto', isCorrect: false },
                                                            ],
                                                        },
                                                    },
                                                ],
                                            },
                                        },
                                    },
                                },
                            ],
                        },
                    },
                    {
                        title: 'Módulo 2 — Dominando os Slash Commands',
                        order: 2,
                        lessons: {
                            create: [
                                {
                                    title: '2.1 Planejar antes de construir: /plan e /grill-me',
                                    order: 1,
                                    contentType: ContentType.PDF,
                                    duration: 420,
                                    description: [
                                        'Antes de alterar qualquer linha de código em tarefas médias ou grandes, alinhe a solução com o agente:',
                                        '• /plan: explora a base de código, esclarece requisitos e gera um plano revisável antes de editar.',
                                        '• /grill-me: entrevista você uma pergunta por vez, com opções recomendadas, para eliminar ambiguidades.',
                                        '',
                                        'Dica avançada: você pode combinar os dois comandos juntos!',
                                        '```prompt',
                                        '/plan /grill-me Quero criar um sistema de notificações por e-mail para novos alunos matriculados.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '2.2 Autonomia e Delegação: /goal, /browser e /swarm',
                                    order: 2,
                                    contentType: ContentType.PDF,
                                    duration: 480,
                                    description: [
                                        'Quando o plano está claro, você pode delegar a execução com diferentes níveis de autonomia:',
                                        '• /goal: mantém o agente trabalhando até que o objetivo seja verificado como completo.',
                                        '• /browser: delega navegação, testes de interface e capturas de tela para o subagente de navegador.',
                                        '• /swarm: divide um projeto entre agentes nomeados e um verificador coordenados em um quadro compartilhado.',
                                        '',
                                        'Teste o subagente de navegador em uma aplicação local:',
                                        '```prompt',
                                        '/browser Abra http://localhost:5173, verifique se a página inicial carrega sem erros no console e capture um screenshot.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '2.3 Suporte Rápido e Visualização: /generative_ui e /antigravity-guide',
                                    order: 3,
                                    contentType: ContentType.PDF,
                                    duration: 300,
                                    description: [
                                        'No Antigravity App, você também conta com comandos para visualizar ideias e consultar a documentação oficial:',
                                        '• /generative_ui: cria widgets interativos (diagramas, gráficos, simuladores) inline ou no painel lateral.',
                                        '• /antigravity-guide: responde dúvidas sobre recursos, configurações e CLI direto da documentação oficial.',
                                        '',
                                        'Experimente gerar um explicador interativo:',
                                        '```prompt',
                                        '/generative_ui Crie um diagrama interativo mostrando o ciclo de vida de uma requisição HTTP em uma API REST.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '2.4 Automação Contínua: /schedule e /automation',
                                    order: 4,
                                    contentType: ContentType.PDF,
                                    duration: 300,
                                    description: [
                                        'Precisa rodar verificações periódicas ou lembretes automáticos?',
                                        '• /schedule: agenda um disparo único ou recorrente (cron) dentro da mesma conversa.',
                                        '• /automation: cria automações recorrentes em segundo plano gerenciadas na aba Automations do Antigravity App.',
                                        '',
                                        'Exemplo prático de agendamento:',
                                        '```prompt',
                                        '/schedule "0 9 * * 1-5" Verifique o status do repositório git e resuma as pendências do projeto.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '2.5 Mini Teste — Escolhendo o Slash Command Certo',
                                    order: 5,
                                    contentType: ContentType.QUIZ,
                                    duration: 300,
                                    description: 'Teste sua capacidade de escolher o comando ideal para cada situação.',
                                    quizzes: {
                                        create: {
                                            title: 'Mini Teste: Slash Commands',
                                            description: 'Selecione a melhor opção para cada cenário.',
                                            questions: {
                                                create: [
                                                    {
                                                        text: 'Qual combinação de comandos faz o agente entrevistar você antes de gerar um plano de implementação?',
                                                        explanation: '/plan /grill-me combina o modo de entrevista estruturada com a geração de plano revisável.',
                                                        order: 1,
                                                        options: {
                                                            create: [
                                                                { text: '/plan /grill-me', isCorrect: true },
                                                                { text: '/compact /btw', isCorrect: false },
                                                                { text: '/browser /schedule', isCorrect: false },
                                                            ],
                                                        },
                                                    },
                                                    {
                                                        text: 'Qual comando divide uma tarefa grande entre agentes especializados e um verificador em um quadro compartilhado?',
                                                        explanation: 'O /swarm coordena múltiplos agentes e um verificador em paralelo.',
                                                        order: 2,
                                                        options: {
                                                            create: [
                                                                { text: '/swarm', isCorrect: true },
                                                                { text: '/btw', isCorrect: false },
                                                                { text: '/clear', isCorrect: false },
                                                            ],
                                                        },
                                                    },
                                                ],
                                            },
                                        },
                                    },
                                },
                            ],
                        },
                    },
                    {
                        title: 'Módulo 3 — Customização e Fluxos Avançados',
                        order: 3,
                        lessons: {
                            create: [
                                {
                                    title: '3.1 Ensinando o agente com /learn',
                                    order: 1,
                                    contentType: ContentType.PDF,
                                    duration: 360,
                                    description: [
                                        'Sempre que você corrigir o agente ou resolver uma configuração complexa, não deixe esse aprendizado se perder no fim da conversa.',
                                        '',
                                        'O comando /learn analisa as correções e padrões da sessão atual e propõe transformar isso em Rules (regras permanentes do projeto) ou Skills (habilidades reutilizáveis), sempre pedindo sua aprovação antes de salvar.',
                                        '',
                                        '```prompt',
                                        '/learn Transforme as convenções de código e testes que definimos nesta sessão em uma regra reutilizável do workspace.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '3.2 Rules, Skills, Plugins e MCP (/agy-customizations)',
                                    order: 2,
                                    contentType: ContentType.PDF,
                                    duration: 360,
                                    description: [
                                        'O Antigravity permite estender o agente de quatro formas principais:',
                                        '• Rules: instruções persistentes aplicadas automaticamente ao projeto.',
                                        '• Skills: guias especializados carregados sob demanda para fluxos complexos.',
                                        '• Plugins: pacotes que agrupam skills, agentes e integrações (/plugin).',
                                        '• MCP (Model Context Protocol): conecta o agente a bancos de dados, APIs e ferramentas externas.',
                                        '',
                                        '```prompt',
                                        '/agy-customizations Explique como criar uma Rule simples para padronizar commits e mensagens de erro neste repositório.',
                                        '```',
                                    ].join('\n'),
                                },
                            ],
                        },
                    },
                    {
                        title: 'Módulo 4 — Projeto Prático Guiado e Desafio Final',
                        order: 4,
                        lessons: {
                            create: [
                                {
                                    title: '4.1 Projeto Guiado: Construindo com /swarm e validando com /browser',
                                    order: 1,
                                    contentType: ContentType.PDF,
                                    duration: 600,
                                    description: [
                                        'Inspirado no Build Guide oficial do Antigravity Learn, vamos colocar tudo em prática criando uma aplicação web interativa a partir de uma pasta vazia usando um único prompt estruturado.',
                                        '',
                                        'Abra uma pasta vazia no Antigravity 2.0 e teste o prompt abaixo:',
                                        '```prompt',
                                        '/swarm Crie um painel interativo de metas de estudo em HTML, CSS e JavaScript puro (sem dependências externas) com gráficos de progresso, filtro por categoria e salvamento em localStorage. Ao finalizar, valide a interface abrindo no navegador.',
                                        '```',
                                    ].join('\n'),
                                },
                                {
                                    title: '4.2 Desafio Prático Final',
                                    order: 2,
                                    contentType: ContentType.ESSAY,
                                    duration: 900,
                                    description:
                                        'Envie sua entrega prática demonstrando o uso do ciclo /plan → execução → verificação no Google Antigravity.',
                                    content: [
                                        'Para concluir o curso, descreva abaixo:',
                                        '1. Qual prompt (com Slash Command) você testou no Google Antigravity.',
                                        '2. Como você dividiu ou revisou o plano antes da execução (/plan ou /grill-me).',
                                        '3. Como verificou o resultado final (testes ou /browser) e o que aprendeu no processo.',
                                    ].join('\n'),
                                },
                            ],
                        },
                    },
                ],
            },
        },
        include: {
            modules: {
                include: {
                    lessons: true,
                },
            },
        },
    });

    console.log(
        `Curso criado com sucesso: "${course.title}" (id: ${course.id}, módulos: ${course.modules.length})`
    );
}

main()
    .catch((e) => {
        console.error(e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
