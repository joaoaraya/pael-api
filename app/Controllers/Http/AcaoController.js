'use strict';

const { v4: newUuid } = require('uuid');
const { checkIsSameUser, checkIsUserPresidente, checkIsUserSecretarioVice, checkIsUserPresidenteComissao } = require('../../Functions/RestricaoDeAcessos');
const { checarAssinaturasNecessarias, checarPareceresNecessarios, checarEmendasPendentes } = require('../../Functions/AcaoChecagens');
const Acao = use('App/Models/Acoes/Acao');
const AcaoProposta = use('App/Models/Acoes/AcaoProposta');
const AcaoEmenda = use('App/Models/Acoes/AcaoEmenda');
const AcaoLicenca = use('App/Models/Acoes/AcaoLicenca');
const AcaoRenuncia = use('App/Models/Acoes/AcaoRenuncia');
const AcaoPropostaTipo = use('App/Models/Acoes/AcaoPropostaTipo');
const AcaoEmendaTipo = use('App/Models/Acoes/AcaoEmendaTipo');
const AcaoAssinaturas = use('App/Models/Acoes/AcaoAssinaturas');
const AcaoComissoesEncaminhadas = use('App/Models/Acoes/AcaoComissoesEncaminhadas');
const AcaoPlenarioVotos = use('App/Models/Acoes/AcaoPlenarioVotos');
const AcaoDocs = use('App/Models/Acoes/AcaoDocs');
const Comissao = use('App/Models/Comissao');
const UserData = use('App/Models/UserData');
const Helpers = use('Helpers');
const Drive = use('Drive');


class AcaoController {

    /* Mostrar todas as ações com filtros */
    async index({ auth, params, response }) {
        try {
            const acaoStatusAtual = params.ds_status_atual;

            // Status existe?
            if (!["todos", "pendente", "redacao", "pauta", "comissao", "plenario", "concluido"].includes(acaoStatusAtual)) {
                return response.status(400).send({ response: "error", message: "Filtro inválido!" });
            }

            // Mostrar todas ações em ordem de ultima atualização
            const acoes = await Acao.query().orderBy('updated_at', 'desc').fetch();

            if (!acoes) {
                return response.status(404).send({ response: "warning", message: "Nenhuma ação encontrada!" });
            }

            let data = [];

            const acoesCompletas = await Promise.all(acoes.toJSON().map(async (acao) => {
                // Obter dados do autor de cada ação
                const user = await UserData.query().select("nm_pessoa").where("id_cim", acao.id_cim_autor).first();

                const acaoAutor = {
                    cim: acao.id_cim_autor,
                    nome: user ? user.nm_pessoa : "AUTOR"
                }

                // Obter titulo do tipo de cada ação
                let acaoTitulo = "Ação";

                if (acao.nm_tipo === "proposta") {
                    const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();
                    acaoTitulo = acaoProposta.nm_tipo;
                }

                if (acao.nm_tipo === "emenda") {
                    acaoTitulo = "emenda de proposta";
                }

                if (acao.nm_tipo === "licenca") {
                    acaoTitulo = "pedido de licença";
                }

                if (acao.nm_tipo === "renuncia") {
                    acaoTitulo = "pedido de renúncia";
                }

                // O usuário logado é o autor da ação ou Presidente?
                const isUser = await checkIsSameUser(acao.id_cim_autor, auth, response);
                const isUserPresidente = await checkIsUserPresidente(auth, response);

                // Adicionar ação na lista se obedecer os filtros
                if ((acao.ds_status_atual === acaoStatusAtual || (acaoStatusAtual === "todos" && acao.ic_ativo && acao.ds_status_atual !== "autor")) &&
                    (
                        (["proposta", "emenda"].includes(acao.nm_tipo)) ||
                        (["licenca", "renuncia"].includes(acao.nm_tipo) && (isUser || isUserPresidente))
                    )) {
                    data.push({
                        id: acao.id,
                        ativo: acao.ic_ativo === 1,
                        tipo: acao.nm_tipo,
                        titulo: acaoTitulo,
                        statusAtual: acao.ds_status_atual,
                        statusFinal: acao.ds_status_final ?? "",
                        dataDeAtualizacao: acao.updated_at,
                        autor: acaoAutor
                    });
                }
            }));

            if (!acoesCompletas) {
                return response.status(422).send({ response: "error", message: "Não foi possível listar ações!" });
            }

            // Organizar resultado por ultima atualização
            data.sort((a, b) => new Date(b.dataDeAtualizacao) - new Date(a.dataDeAtualizacao));

            return response.status(200).send(data);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Mostrar todas as ações que usuário logado é autor */
    async indexByUser({ auth, response }) {
        try {
            const userData = await UserData.query().where("id_cim", auth.user.id_cim).first();

            // Mostrar todas as ações do usuário em ordem de ultima atualização
            const acoes = await Acao.query().where("id_cim_autor", userData.id_cim).orderBy('updated_at', 'desc').fetch();

            if (!acoes) {
                return response.status(404).send({ response: "warning", message: "Nenhuma ação encontrada!" });
            }

            let data = [];

            const acoesCompletas = await Promise.all(acoes.toJSON().map(async (acao) => {
                // Obter titulo do tipo de cada ação
                let acaoTitulo = "Ação";

                if (acao.nm_tipo === "proposta") {
                    const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();
                    acaoTitulo = acaoProposta.nm_tipo;
                }

                if (acao.nm_tipo === "emenda") {
                    acaoTitulo = "emenda de proposta";
                }

                if (acao.nm_tipo === "licenca") {
                    acaoTitulo = "pedido de licença";
                }

                if (acao.nm_tipo === "renuncia") {
                    acaoTitulo = "pedido de renúncia";
                }

                // Adicionar todas ações na lista 
                data.push({
                    id: acao.id,
                    ativo: acao.ic_ativo === 1,
                    tipo: acao.nm_tipo,
                    titulo: acaoTitulo,
                    statusAtual: acao.ds_status_atual,
                    statusFinal: acao.ds_status_final ?? "",
                    dataDeAtualizacao: acao.updated_at,
                    autor: {
                        cim: userData.id_cim,
                        nome: userData.nm_pessoa
                    }
                });
            }));

            if (!acoesCompletas) {
                return response.status(422).send({ response: "error", message: "Não foi possível listar ações!" });
            }

            // Organizar resultado por ultima atualização
            data.sort((a, b) => new Date(b.dataDeAtualizacao) - new Date(a.dataDeAtualizacao));

            return response.status(200).send(data);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Mostrar todas as ações pendentes que dependem do usuário logado */
    async indexToUser({ auth, response }) {
        try {
            // Mostrar todas as ações ativas em ordem de ultima atualização
            const acoes = await Acao.query().where("ic_ativo", 1).orderBy('updated_at', 'desc').fetch();

            if (!acoes) {
                return response.status(404).send({ response: "warning", message: "Nenhuma ação encontrada!" });
            }

            // O usuário é Presidente, vice ou secretario?
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            let data = [];

            const acoesCompletas = await Promise.all(acoes.toJSON().map(async (acao) => {
                // Obter dados do autor de cada ação
                const user = await UserData.query().select("nm_pessoa").where("id_cim", acao.id_cim_autor).first();

                const acaoAutor = {
                    cim: acao.id_cim_autor,
                    nome: user ? user.nm_pessoa : "AUTOR"
                }

                // Obter titulo do tipo de cada ação
                let acaoTitulo = "Ação";

                if (acao.nm_tipo === "proposta") {
                    const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();
                    acaoTitulo = acaoProposta.nm_tipo;
                }

                if (acao.nm_tipo === "emenda") {
                    acaoTitulo = "emenda de proposta";
                }

                if (acao.nm_tipo === "licenca") {
                    acaoTitulo = "pedido de licença";
                }

                if (acao.nm_tipo === "renuncia") {
                    acaoTitulo = "pedido de renúncia";
                }


                // ---- Funções para checar se as pendências pertencem ao usuário autenticado ----

                // O autor da ação tem ajustes pendentes?
                const ajustePendenteAutor = acao.id_cim_autor === auth.user.id_cim && acao.ds_status_atual === "autor";

                // O parecer da comissão encaminhada está pendente com o Presidente?
                let parecerPendenteComissao = false;

                if (["proposta", "emenda"].includes(acao.nm_tipo)) {
                    // Para cada comissão encaminhada, checar se o usuário auth é presidente dessa comissão e ainda não enviou seu parecer
                    const comissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();

                    if (comissoesEncaminhadas) {
                        await Promise.all(comissoesEncaminhadas.toJSON().map(async (comissaoEncaminhada) => {
                            const isUserPresidenteComissao = await checkIsUserPresidenteComissao(comissaoEncaminhada.id_comissao, auth);

                            if (isUserPresidenteComissao && comissaoEncaminhada.ds_parecer === "") {
                                parecerPendenteComissao = true;
                            }
                        }));
                    }
                }

                // Ações pendentes do Presidente
                let acaoPendentePresidente = false;

                if (isUserPresidente) {
                    const statusAtual = acao.ds_status_atual;

                    // Ações...
                    if (["pendente", "redacao", "plenario"].includes(statusAtual)) {
                        acaoPendentePresidente = true;
                    }

                    // Ações em pauta com assinaturas suficientes
                    if (statusAtual === "pauta") {
                        // A ação tem o mínimo de assinaturas? 
                        const assinaturasNecessarias = await checarAssinaturasNecessarias(acao);

                        if (assinaturasNecessarias) {
                            acaoPendentePresidente = true;
                        }
                    }

                    // Ações em comissão com todos os pareceres
                    if (statusAtual === "comissao") {
                        // Todas comissões deram seu parecer?
                        const pareceresNecessarios = await checarPareceresNecessarios(acao);

                        if (pareceresNecessarios) {
                            acaoPendentePresidente = true;
                        }
                    }
                }

                // Ações pendentes do Secretário ou Vice-Presidente
                let acaoPendenteSecretarioVice = false;

                if (isUserSecretarioVice) {
                    const statusAtual = acao.ds_status_atual;

                    // Ações em pauta com assinaturas suficientes (para enc. comissão)
                    if (statusAtual === "pauta") {
                        // A ação tem o mínimo de assinaturas? 
                        const assinaturasNecessarias = await checarAssinaturasNecessarias(acao);

                        if (assinaturasNecessarias) {
                            acaoPendenteSecretarioVice = true;
                        }
                    }

                    // Ações em comissão com todos os pareceres (para enc. plenário)
                    if (statusAtual === "comissao") {
                        // Todas comissões deram seu parecer?
                        const pareceresNecessarios = await checarPareceresNecessarios(acao);

                        if (pareceresNecessarios) {
                            acaoPendenteSecretarioVice = true;
                        }
                    }
                }

                // Adicionar ação na lista se obedecer as pendências
                if (ajustePendenteAutor ||
                    parecerPendenteComissao ||
                    acaoPendentePresidente ||
                    acaoPendenteSecretarioVice) {
                    data.push({
                        id: acao.id,
                        ativo: acao.ic_ativo === 1,
                        tipo: acao.nm_tipo,
                        titulo: acaoTitulo,
                        statusAtual: acao.ds_status_atual,
                        statusFinal: acao.ds_status_final ?? "",
                        dataDeAtualizacao: acao.updated_at,
                        autor: acaoAutor
                    });
                }
            }));

            if (!acoesCompletas) {
                return response.status(422).send({ response: "error", message: "Não foi possível listar ações!" });
            }

            // Organizar resultado por ultima atualização
            data.sort((a, b) => new Date(b.dataDeAtualizacao) - new Date(a.dataDeAtualizacao));

            return response.status(200).send(data);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Mostrar uma ação */
    async show({ auth, params, response }) {
        try {
            // O ID da ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(404).send({ response: "error", message: "Ação não encontrada!" });
            }

            let data = {
                id: acao.id,
                ativo: acao.ic_ativo === 1,
                tipo: acao.nm_tipo,
                statusAtual: acao.ds_status_atual,
                statusFinal: acao.ds_status_final ?? "",
                cimAutor: acao.id_cim_autor,
                dataDeCriacao: acao.created_at,
                dataDeAtualizacao: acao.updated_at,
            }

            // Qual o tipo da ação?
            const acaoTipo = acao.nm_tipo;


            // --- Ação de Proposta --- 
            if (acaoTipo === "proposta") {
                // A proposta existe?
                const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();

                if (!acaoProposta) {
                    return response.status(404).send({ response: "error", message: "Proposta ausente!" });
                }

                // Buscar dados de cada tabela pelo ID da ação
                const acaoPropostaTipo = await AcaoPropostaTipo.query().where("nm_tipo", acaoProposta.nm_tipo).first();
                const acaoAssinaturas = await AcaoAssinaturas.query().where("id_acao", acao.id).fetch();
                const acaoComissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();
                const acaoEmenda = await AcaoEmenda.query().select("id_acao").where("id_acao_da_proposta", acao.id).fetch();
                const acaoPlenarioVotos = await AcaoPlenarioVotos.query().where("id_acao", acao.id).first();
                const acaoDocs = await AcaoDocs.query().where("id_acao", acao.id).fetch();

                // Caso for encontrado dados em cada tabela, inseri-los em objetos
                data.titulo = acaoProposta.nm_tipo;

                let conteudoProposta = {
                    textoProposta: acaoProposta.ds_proposta,
                    alteracoes: acaoProposta.ds_alteracao ?? ""
                }

                if (acaoPropostaTipo) {
                    conteudoProposta.info = {
                        titulo: `${acaoPropostaTipo.nm_tipo} (${acaoPropostaTipo.ds_lei}):`,
                        descricao: acaoPropostaTipo.ds_tipo
                    }
                    conteudoProposta.assinaturasNecessarias = acaoPropostaTipo.nr_assinaturas_necessarias;
                }

                if (acaoAssinaturas) {
                    // Para cada 'id_cim' encontrado na tabela, buscar o nome desse 'id_cim' na tabela userData
                    const assinaturas = await Promise.all(acaoAssinaturas.toJSON().map(async (assinante) => {
                        const user = await UserData.query().select("nm_pessoa").where("id_cim", assinante.id_cim).first();

                        return {
                            cim: assinante.id_cim,
                            nome: user.nm_pessoa
                        }
                    }));

                    if (assinaturas.length) {
                        conteudoProposta.assinaturas = assinaturas;
                    }
                }

                if (acaoComissoesEncaminhadas) {
                    const comissoesEncaminhadas = await Promise.all(acaoComissoesEncaminhadas.toJSON().map(async (comissaoEncaminhada) => {
                        // Para cada 'id_comissao' encontrado na tabela, buscar nome dessa 'id_comissao' na tabela comissao
                        const comissao = await Comissao.query().select("nm_comissao").where("id", comissaoEncaminhada.id_comissao).first();

                        return {
                            id: comissaoEncaminhada.id_comissao,
                            nome: comissao.nm_comissao,
                            parecer: comissaoEncaminhada.ds_parecer ?? ""
                        }
                    }));

                    if (comissoesEncaminhadas.length) {
                        conteudoProposta.comissoesEncaminhadas = comissoesEncaminhadas;
                    }
                }

                conteudoProposta.aceitarEmendas = acaoProposta.ic_aceitar_emenda === 1;

                if (acaoEmenda) {
                    // Para cada 'id_acao_da_proposta' encontrado na tabela, buscar dados de cada emenda 'id_acao' na tabela acao
                    const emendasVinculadas = await Promise.all(acaoEmenda.toJSON().map(async (emendaVinculada) => {
                        const acao = await Acao.query().where("id", emendaVinculada.id_acao).first();

                        return {
                            id: emendaVinculada.id_acao,
                            ativo: acao.ic_ativo === 1,
                            statusFinal: acao.ds_status_final ?? ""
                        }
                    }));

                    if (emendasVinculadas.length) {
                        conteudoProposta.emendasVinculadas = emendasVinculadas;
                    }
                }

                if (acaoPlenarioVotos) {
                    conteudoProposta.plenarioVotos = {
                        aFavor: acaoPlenarioVotos.nr_votos_a_favor,
                        contra: acaoPlenarioVotos.nr_votos_contra,
                        abstencao: acaoPlenarioVotos.nr_votos_abstencao
                    }
                }

                if (acaoDocs) {
                    // Para cada 'id_acao' encontrado na tabela, agrupar em array os dados de todos os anexos
                    const anexos = acaoDocs.toJSON().map((anexo) => ({
                        titulo: anexo.nm_doc,
                        nomeArquivo: anexo.nm_doc_file
                    }));

                    if (anexos.length) {
                        conteudoProposta.anexos = anexos;
                    }
                }

                // Após adicionar todos os dados ao 'conteudoProposta', inseri-lo no objeto 'data'
                data.conteudoProposta = conteudoProposta;
            }


            // --- Ação de Emenda --- 
            if (acaoTipo === "emenda") {
                // A emenda existe?
                const acaoEmenda = await AcaoEmenda.query().where("id_acao", acao.id).first();

                if (!acaoEmenda) {
                    return response.status(404).send({ response: "error", message: "Emenda ausente!" });
                }

                // Buscar dados de cada tabela pelo ID da ação
                const acaoEmendaTipo = await AcaoEmendaTipo.query().where("nm_tipo", acaoEmenda.nm_tipo).first();
                const acaoComissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();
                const acaoPlenarioVotos = await AcaoPlenarioVotos.query().where("id_acao", acao.id).first();

                // Caso for encontrado dados em cada tabela, inseri-los em objetos
                data.titulo = "emenda de proposta"

                let conteudoEmenda = {
                    idPropostaVinculada: acaoEmenda.id_acao_da_proposta,
                    textoArtigo: acaoEmenda.ds_artigo,
                    textoProposta: acaoEmenda.ds_proposta,
                    textoJustificativa: acaoEmenda.ds_justificativa,
                    alteracoes: acaoEmenda.ds_alteracao ?? ""
                }

                if (acaoEmendaTipo) {
                    conteudoEmenda.info = {
                        titulo: `${acaoEmendaTipo.nm_tipo}:`,
                        descricao: acaoEmendaTipo.ds_tipo
                    }
                }

                if (acaoComissoesEncaminhadas) {
                    // Para cada 'id_comissao' encontrado na tabela, buscar nome dessa 'id_comissao' na tabela comissao
                    const comissoesEncaminhadas = await Promise.all(acaoComissoesEncaminhadas.toJSON().map(async (comissaoEncaminhada) => {
                        const comissao = await Comissao.query().select("nm_comissao").where("id", comissaoEncaminhada.id_comissao).first();

                        return {
                            id: comissaoEncaminhada.id_comissao,
                            nome: comissao.nm_comissao,
                            parecer: comissaoEncaminhada.ds_parecer ?? ""
                        }
                    }));

                    if (comissoesEncaminhadas.length) {
                        conteudoEmenda.comissoesEncaminhadas = comissoesEncaminhadas;
                    }
                }

                if (acaoPlenarioVotos) {
                    conteudoEmenda.plenarioVotos = {
                        aFavor: acaoPlenarioVotos.nr_votos_a_favor,
                        contra: acaoPlenarioVotos.nr_votos_contra,
                        abstencao: acaoPlenarioVotos.nr_votos_abstencao
                    }
                }

                // Após adicionar todos os dados ao 'conteudoEmenda', inseri-lo no objeto 'data'
                data.conteudoEmenda = conteudoEmenda;
            }


            // --- Ação de Pedidos --- 
            if (["licenca", "renuncia"].includes(acaoTipo)) {
                // O usuário logado é o autor da ação ou Presidente?
                const isUser = await checkIsSameUser(acao.id_cim_autor, auth, response);
                const isUserPresidente = await checkIsUserPresidente(auth, response);

                if (!isUser && !isUserPresidente) {
                    return response.status(403).send({ response: "error", message: "Permição negada!" });
                }

                // Pedido de Licença 
                if (acaoTipo === "licenca") {
                    // A ação existe?
                    const acaoLicenca = await AcaoLicenca.query().where("id_acao", acao.id).first();

                    if (!acaoLicenca) {
                        return response.status(404).send({ response: "error", message: "Pedido de licença ausente!" });
                    }

                    data.titulo = "pedido de licença"

                    data.conteudoLicenca = {
                        motivo: acaoLicenca.ds_motivo,
                        diasAfastamento: acaoLicenca.nr_dias_afastamento
                    }
                }

                // Pedido de Renúncia
                if (acaoTipo === "renuncia") {
                    // A ação existe?
                    const acaoRenuncia = await AcaoRenuncia.query().where("id_acao", acao.id).first();

                    if (!acaoRenuncia) {
                        return response.status(404).send({ response: "error", message: "Pedido de renúncia ausente!" });
                    }

                    data.titulo = "pedido de renúncia"

                    data.conteudoRenuncia = { textoFormal: acaoRenuncia.ds_motivo }
                }
            }

            return response.status(200).send(data);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Mostrar detalhes de um tipo de ação */
    async showDetails({ params, response }) {
        try {
            const acaoTipo = params.nm_tipo;
            const acaoSubtipo = params.nm_subtipo.replace(/-/g, ' ');

            // Aceitar apenas "proposta" ou "emenda"
            if (!["proposta", "emenda"].includes(acaoTipo)) {
                return response.status(404).send({ response: "error", message: "Tipo de ação inválido!" });
            }

            // Proposta
            if (acaoTipo === "proposta") {
                const proposta = await AcaoPropostaTipo.query().where("nm_tipo", acaoSubtipo).first();

                if (!proposta) {
                    return response.status(404).send({ response: "error", message: "Tipo de ação inválido!" });
                }

                const data = {
                    titulo: proposta.nm_tipo,
                    info: {
                        titulo: `${proposta.nm_tipo} (${proposta.ds_lei}):`,
                        descricao: proposta.ds_tipo
                    },
                    assinaturasNecessarias: proposta.nr_assinaturas_necessarias
                }

                return response.status(200).send(data);
            }

            // Emenda
            if (acaoTipo === "emenda") {
                const emendaTipos = await AcaoEmendaTipo.query().fetch();

                let data;

                if (emendaTipos) {
                    const tipos = emendaTipos.toJSON().map((tipo) => ({
                        id: tipo.id,
                        titulo: tipo.nm_tipo,
                        descricao: tipo.ds_tipo
                    }));

                    if (tipos.length) {
                        data = {
                            tipos: tipos
                        }
                    }
                }

                return response.status(200).send(data);
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Criar um tipo de Ação */
    async store({ auth, params, request, response }) {
        try {
            const acaoTipo = params.nm_tipo;
            const uuid = newUuid();

            const newAcaoTipo = async (data, tabela) => {
                const newAcao = await tabela.create(data);
                return newAcao;
            }

            // A ação tem esses tipos no parametro?
            if (!["proposta", "emenda", "licenca", "renuncia"].includes(acaoTipo)) {
                return response.status(400).send({ response: "error", message: "Ação inválida!" });
            }

            // Dados base das ações
            let data = {
                acao: {
                    id: uuid,
                    ic_ativo: 1,
                    nm_tipo: acaoTipo,
                    ds_status_atual: "redacao",
                    id_cim_autor: auth.user.id_cim
                }
            }


            // --- Ação de Proposta --- 
            if (acaoTipo === "proposta") {
                data.proposta = {
                    id_acao: uuid,
                    nm_tipo: request.input("tipo"),
                    ds_proposta: request.input("texto"),
                    ic_aceitar_emenda: request.input("aceitarEmenda") ? 1 : 0,
                }

                await newAcaoTipo(data.proposta, AcaoProposta);
            }


            // --- Ação de Emenda --- 
            if (acaoTipo === "emenda") {
                data.ememnda = {
                    id_acao: uuid,
                    id_acao_da_proposta: request.input("idProposta"),
                    nm_tipo: request.input("tipo"),
                    ds_artigo: request.input("textoArtigo"),
                    ds_proposta: request.input("textoProposta"),
                    ds_justificativa: request.input("textoJustificativa")
                }

                // O ID da proposta existe?
                const acaoProposta = await Acao.query().where("id", data.ememnda.id_acao_da_proposta).first();

                if (!acaoProposta) {
                    return response.status(400).send({ response: "error", message: "Proposta inválida!" });
                }

                // A proposta ainda está ativa?
                if (!acaoProposta.ic_ativo) {
                    return response.status(400).send({ response: "error", message: "Proposta inativa!" });
                }

                // A proposta está com o autor ou em plenário?
                if (["autor", "plenario"].includes(acaoProposta.ds_status_atual)) {
                    return response.status(400).send({ response: "error", message: "Não é possivel criar emendas no status atual da proposta!" });
                }

                // A proposta aceita emendas?
                const propostaAceitaEmendas = await AcaoProposta.query()
                    .where("id_acao", data.ememnda.id_acao_da_proposta)
                    .where("ic_aceitar_emenda", 1)
                    .first();

                if (!propostaAceitaEmendas) {
                    return response.status(400).send({ response: "error", message: "Proposta não aceita emendas!" });
                }

                await newAcaoTipo(data.ememnda, AcaoEmenda);
            }


            // --- Ação de Pedidos --- 
            if (acaoTipo === "licenca" || acaoTipo === "renuncia") {
                // O usuário é Presidente?
                const isUserPresidente = await checkIsUserPresidente(auth, response);

                if (isUserPresidente) {
                    return response.status(422).send({ response: "error", message: "O Presidente não precisa solicitar pedidos a sí mesmo!" });
                }

                // O pedido ainda está pendente?
                const acaoPendente = await Acao.query()
                    .where("nm_tipo", acaoTipo)
                    .where("ds_status_atual", "pendente")
                    .where("id_cim_autor", data.acao.id_cim_autor)
                    .first();

                if (acaoPendente) {
                    return response.status(422).send({ response: "error", message: "Seu pedido ainda está pendente!" });
                }

                // Mudar o status da ação para:
                data.acao.ds_status_atual = "pendente";

                // Pedido de Licença
                if (acaoTipo === "licenca") {
                    data.licenca = {
                        id_acao: uuid,
                        ds_motivo: request.input("motivo"),
                        nr_dias_afastamento: request.input("dias")
                    }

                    await newAcaoTipo(data.licenca, AcaoLicenca);
                }

                // Pedido de Renúncia
                if (acaoTipo === "renuncia") {
                    data.renuncia = {
                        id_acao: uuid,
                        ds_motivo: request.input("motivo")
                    }

                    await newAcaoTipo(data.renuncia, AcaoRenuncia);
                }
            }

            await Acao.create(data.acao);

            return response.status(200).send({ response: "success", message: "Nova ação criada!", details: data });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Atualizar dados e status de uma ação  */
    async update({ auth, params, request, response }) {
        try {
            // O ID da ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(400).send({ response: "error", message: "Ação inválida!" });
            }

            // O usuário logado é o autor da ação ou Presidente?
            const isUser = await checkIsSameUser(acao.id_cim_autor, auth, response);
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            // Qual o status atual da ação?
            const acaoStatusAtual = acao.ds_status_atual;

            // Qual o novo status?
            const acaoStatus = params.new_status;

            // Qual é o tipo da ação?
            const acaoTipo = acao.nm_tipo;


            // --- Ação de Proposta --- 
            if (acaoTipo === "proposta") {
                const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();

                // Enviar ajuste para o autor (Ação do Presidente)
                if (acaoStatus === "autor") {
                    // Só pode atualizar o status para "autor" se o atual for "redacao"
                    if (acaoStatusAtual !== "redacao") {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para o autor fora da redação!" });
                    }

                    if (!isUserPresidente) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente!" });
                    }

                    const data = {
                        acao: {
                            ds_status_atual: acaoStatus
                        },
                        proposta: {
                            ds_alteracao: request.input("alteracao")
                        }
                    }

                    await Acao.query().where("id", acao.id).update(data.acao);
                    await AcaoProposta.query().where("id_acao", acao.id).update(data.proposta);

                    return response.status(200).send({ response: "success", message: "Solicitação de alterações enviado para o autor!" });
                }

                // Enivar ação para redação de análise do Presidente (Ação do Autor)
                else if (acaoStatus === "redacao") {
                    // Só pode atualizar o status para "redacao" se o atual for "autor"
                    if (acaoStatusAtual !== "autor") {
                        return response.status(400).send({ response: "error", message: "Não é permitido enviar novas alterações!" });
                    }

                    if (!isUser) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do autor!" });
                    }

                    const data = {
                        acao: {
                            ds_status_atual: acaoStatus
                        },
                        proposta: {
                            ds_proposta: request.input("texto")
                        }
                    }

                    await Acao.query().where("id", acao.id).update(data.acao);
                    await AcaoProposta.query().where("id_acao", acao.id).update(data.proposta);

                    return response.status(200).send({ response: "success", message: "Alterações enviadas para o Presidente!" });
                }

                // Enviar ação para a pauta (Ação do Presidente)
                else if (acaoStatus === "pauta") {
                    // Só pode atualizar o status para "pauta" se o atual for "redação" ou ele mesmo
                    if (!["redacao", "pauta"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para pauta se não estiver em redação!" });
                    }

                    // Aprovar a ação de redação para pauta (Presidente)
                    if (acaoStatusAtual === "redacao") {
                        if (!isUserPresidente) {
                            return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente!" });
                        }

                        const data = {
                            ds_status_atual: acaoStatus
                        }

                        await Acao.query().where("id", acao.id).update(data);
                        return response.status(200).send({ response: "success", message: "Ação movida para a pauta!" });
                    }

                    // Registrar uma assinatura (Todos usuários exceto o autor)
                    if (acaoStatusAtual === "pauta") {
                        if (isUser) {
                            return response.status(403).send({ response: "error", message: "O autor não pode assinar sua própria ação!" });
                        }

                        // O usuário ja assinou?
                        const assinatura = await AcaoAssinaturas.query()
                            .where("id_acao", acao.id)
                            .where("id_cim", auth.user.id_cim)
                            .first();

                        if (assinatura) {
                            return response.status(403).send({ response: "error", message: "Assinatura já registrada!" });
                        }

                        const data = {
                            id_acao: acao.id,
                            id_cim: auth.user.id_cim
                        }

                        await AcaoAssinaturas.create(data);
                        return response.status(200).send({ response: "success", message: "Assinatura registrada!" });
                    }
                }

                // Enviar ação para uma ou mais comissões (Ação do Presidente)
                else if (acaoStatus === "comissao") {
                    // Só pode atualizar o status para "comissão" se o atual for "pauta" ou ele mesmo
                    if (!["pauta", "comissao"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para comissão se não estiver em pauta!" });
                    }

                    // A ação tem o mínimo de assinaturas? 
                    const assinaturasNecessarias = await checarAssinaturasNecessarias(acao);

                    if (!assinaturasNecessarias) {
                        return response.status(400).send({ response: "error", message: "Quantidade de assinaturas abaixo do mínimo!" });
                    }

                    // Sou o Presidente, vice ou secretario?
                    if (!isUserPresidente && !isUserSecretarioVice) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente, Vice ou Secretário!" });
                    }

                    // A comissão existe?
                    const id_comissao = request.input("id_comissao");
                    const comissao = await Comissao.query().select("id").where("id", id_comissao).first();

                    if (!comissao) {
                        return response.status(404).send({ response: "error", message: "Comissão não encontrada!" });
                    }

                    // A comissão ja foi encaminhada?
                    const comissaoEncaminhada = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).where("id_comissao", comissao.id).first();

                    if (comissaoEncaminhada) {
                        return response.status(400).send({ response: "error", message: "Comissão já encaminhada!" });
                    }

                    // Encaminhar para a comissão...
                    const data = {
                        acao: {
                            ds_status_atual: acaoStatus
                        },
                        comissao: {
                            id_acao: acao.id,
                            id_comissao: comissao.id,
                            ds_parecer: "",
                        }
                    }

                    await Acao.query().where("id", acao.id).update(data.acao);
                    await AcaoComissoesEncaminhadas.create(data.comissao);

                    return response.status(200).send({ response: "success", message: "Encaminhado para a comissão!" });
                }

                // Enviar ação para o plenário (Ação do Presidente)
                else if (acaoStatus === "plenario") {
                    // Só pode atualizar o status para "plenario" se o atual for "comissao" ou ele mesmo
                    if (!["comissao", "plenario"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para plenário se não estiver em comissão!" });
                    }

                    // Todas comissões deram seu parecer?
                    const pareceresNecessarios = await checarPareceresNecessarios(acao);

                    if (!pareceresNecessarios) {
                        return response.status(400).send({ response: "error", message: "Aguarde todas as comissões enviarem seu parecer!" });
                    }

                    // Existem emendas pendentes?
                    if (acaoProposta.ic_aceitar_emenda) {
                        const emendasPendentes = await checarEmendasPendentes(acao);

                        if (emendasPendentes) {
                            return response.status(400).send({ response: "error", message: "Aguarde todas as emendas serem concluídas!" });
                        }
                    }

                    // Sou o Presidente, vice ou secretario?
                    if (!isUserPresidente && !isUserSecretarioVice) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente, Vice ou Secretário!" });
                    }

                    // Encaminhar para o plenário
                    const data = {
                        ds_status_atual: acaoStatus
                    }

                    await Acao.query().where("id", acao.id).update(data);
                    return response.status(200).send({ response: "success", message: "Encaminhado para o plenário!" });
                }

                // Finalizar a ação (Ação do Presidente)
                else if (acaoStatus === "concluido") {
                    // Status final é valido?
                    const statusFinal = request.input("statusFinal");

                    if (!["aprovado", "reprovado"].includes(statusFinal)) {
                        return response.status(400).send({ response: "error", message: "Status final inválido!" });
                    }

                    // Se aprovar ação com o status atual fora do plenario...
                    if (statusFinal === "aprovado") {
                        if (acaoStatusAtual !== "plenario") {
                            return response.status(400).send({ response: "error", message: "Não é possível aprovar ação antes do plenário!" });
                        }

                        // Foi registrado votos do plenário?
                        const plenarioVotos = await AcaoPlenarioVotos.query().where("id_acao", acao.id).first();

                        if (!plenarioVotos) {
                            return response.status(400).send({ response: "error", message: "Não é possível aprovar ação sem os votos do plenário!" });
                        }
                    }

                    const data = {
                        ic_ativo: 0,
                        ds_status_atual: acaoStatus,
                        ds_status_final: statusFinal
                    }

                    await Acao.query().where("id", acao.id).update(data);
                    return response.status(200).send({ response: "success", message: "Ação concluída!", details: data });
                }

                else {
                    return response.status(400).send({ response: "error", message: "Status inválido!" });
                }
            }


            // --- Ação de Emenda de Proposta --- 
            if (acaoTipo === "emenda") {

                // Enviar ajuste para o autor (Ação do Presidente)
                if (acaoStatus === "autor") {
                    // Só pode atualizar o status para "autor" se o atual for "redacao"
                    if (acaoStatusAtual !== "redacao") {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para o autor fora da redação!" });
                    }

                    if (!isUserPresidente) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente!" });
                    }

                    const data = {
                        acao: {
                            ds_status_atual: acaoStatus
                        },
                        emenda: {
                            ds_alteracao: request.input("alteracao")
                        }
                    }

                    await Acao.query().where("id", acao.id).update(data.acao);
                    await AcaoEmenda.query().where("id_acao", acao.id).update(data.emenda);

                    return response.status(200).send({ response: "success", message: "Solicitação de alterações enviado para o autor!" });
                }

                // Enivar ação para redação de análise do Presidente (Ação do Autor)
                else if (acaoStatus === "redacao") {
                    // Só pode atualizar o status para "redacao" se o atual for "autor"
                    if (acaoStatusAtual !== "autor") {
                        return response.status(400).send({ response: "error", message: "Não é permitido enviar novas alterações!" });
                    }

                    if (!isUser) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do autor!" });
                    }

                    const input = {
                        artigo: request.input("textoArtigo"),
                        proposta: request.input("textoProposta"),
                        justificativa: request.input("textoJustificativa")
                    }

                    const data = {
                        acao: {
                            ds_status_atual: acaoStatus
                        },
                        emenda: {
                            ...(input.artigo && { ds_artigo: input.artigo }),
                            ...(input.proposta && { ds_proposta: input.proposta }),
                            ...(input.justificativa && { ds_justificativa: input.justificativa })
                        }
                    };

                    await Acao.query().where("id", acao.id).update(data.acao);
                    await AcaoEmenda.query().where("id_acao", acao.id).update(data.emenda);

                    return response.status(200).send({ response: "success", message: "Alterações enviadas para o Presidente!" });
                }

                // Enviar ação para uma ou mais comissões (Ação do Presidente)
                else if (acaoStatus === "comissao") {
                    // Só pode atualizar o status para "comissão" se o atual for "redacao" ou ele mesmo
                    if (!["redacao", "comissao"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para comissão se não estiver em redação!" });
                    }

                    // Sou o Presidente, vice ou secretario?
                    if (!isUserPresidente && !isUserSecretarioVice) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente, Vice ou Secretário!" });
                    }

                    // A comissão existe?
                    const id_comissao = request.input("id_comissao");
                    const comissao = await Comissao.query().select("id").where("id", id_comissao).first();

                    if (!comissao) {
                        return response.status(404).send({ response: "error", message: "Comissão não encontrada!" });
                    }

                    // A comissão ja foi encaminhada?
                    const comissaoEncaminhada = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).where("id_comissao", comissao.id).first();

                    if (comissaoEncaminhada) {
                        return response.status(400).send({ response: "error", message: "Comissão já encaminhada!" });
                    }

                    // Encaminhar para a comissão...
                    const data = {
                        acao: {
                            ds_status_atual: acaoStatus
                        },
                        comissao: {
                            id_acao: acao.id,
                            id_comissao: comissao.id,
                            ds_parecer: "",
                        }
                    }

                    await Acao.query().where("id", acao.id).update(data.acao);
                    await AcaoComissoesEncaminhadas.create(data.comissao);

                    return response.status(200).send({ response: "success", message: "Encaminhado para a comissão!" });
                }

                // Enviar ação para o plenário (Ação do Presidente)
                else if (acaoStatus === "plenario") {
                    // Só pode atualizar o status para "plenario" se o atual for "comissao" ou ele mesmo
                    if (!["comissao", "plenario"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para plenário se não estiver em comissão!" });
                    }

                    // Todas comissões deram seu parecer?
                    const pareceresNecessarios = await checarPareceresNecessarios(acao);

                    if (!pareceresNecessarios) {
                        return response.status(400).send({ response: "error", message: "Aguarde todas as comissões enviarem seu parecer!" });
                    }

                    // Sou o Presidente, vice ou secretario?
                    if (!isUserPresidente && !isUserSecretarioVice) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente, Vice ou Secretário!" });
                    }

                    // Encaminhar para o plenário
                    const data = {
                        ds_status_atual: acaoStatus
                    }

                    await Acao.query().where("id", acao.id).update(data);
                    return response.status(200).send({ response: "success", message: "Encaminhado para o plenário!" });
                }

                // Finalizar a ação (Ação do Presidente)
                else if (acaoStatus === "concluido") {
                    // Status final é valido?
                    const statusFinal = request.input("statusFinal");

                    if (!["aprovado", "reprovado"].includes(statusFinal)) {
                        return response.status(400).send({ response: "error", message: "Status final inválido!" });
                    }

                    // Se aprovar ação com o status atual fora do plenario...
                    if (statusFinal === "aprovado") {
                        if (acaoStatusAtual !== "plenario") {
                            return response.status(400).send({ response: "error", message: "Não é possível aprovar ação antes do plenário!" });
                        }

                        // Foi registrado votos do plenário?
                        const plenarioVotos = await AcaoPlenarioVotos.query().where("id_acao", acao.id).first();

                        if (!plenarioVotos) {
                            return response.status(400).send({ response: "error", message: "Não é possível aprovar ação sem os votos do plenário!" });
                        }
                    }

                    const data = {
                        ic_ativo: 0,
                        ds_status_atual: acaoStatus,
                        ds_status_final: statusFinal
                    }

                    await Acao.query().where("id", acao.id).update(data);
                    return response.status(200).send({ response: "success", message: "Ação concluída!", details: data });
                }

                else {
                    return response.status(400).send({ response: "error", message: "Status inválido!" });
                }
            }


            // --- Ação de Pedidos --- 
            if (acaoTipo === "licenca" || acaoTipo === "renuncia") {

                // Finalizar a ação (Ação do Presidente)
                if (acaoStatus === "concluido") {
                    // Status final é valido?
                    const statusFinal = request.input("statusFinal");

                    if (!["aprovado", "reprovado"].includes(statusFinal)) {
                        return response.status(400).send({ response: "error", message: "Status final inválido!" });
                    }

                    const data = {
                        acao: {
                            ic_ativo: 0,
                            ds_status_atual: acaoStatus,
                            ds_status_final: statusFinal
                        },
                        userData: {
                            ic_ativo: 0,
                            ds_situacao: acaoTipo === "licenca" ? "LICENCIADO" : "RENUNCIADO",
                            dt_situacao: new Date() // Data atual
                        }
                    }

                    await Acao.query().where("id", acao.id).update(data.acao);

                    if (statusFinal === "aprovado") {
                        await UserData.query().where("id_cim", acao.id_cim_autor).update(data.userData);
                    }
                    return response.status(200).send({ response: "success", message: "Ação concluída!", details: data });
                }

                else {
                    return response.status(400).send({ response: "error", message: "Status inválido!" });
                }
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Registrar assinatura do deputado */
    async pautaAssinatura({ auth, params, response }) {
        try {
            // A ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(400).send({ response: "error", message: "Ação inválida!" });
            }

            // O tipo da ação é proposta?
            if (acao.nm_tipo !== "proposta") {
                return response.status(400).send({ response: "error", message: "Ação exclusiva para proposta!" });
            }

            // O status atual da ação está em pauta?
            if (acao.ds_status_atual !== "pauta") {
                return response.status(400).send({ response: "error", message: "Não é possível registrar assinatura fora da pauta!" });
            }

            // O usuário é o autor?
            const isUser = await checkIsSameUser(acao.id_cim_autor, auth, response);

            if (isUser) {
                return response.status(403).send({ response: "error", message: "Não é permitido assinar a própria ação!" });
            }

            // O usuário ja assinou?
            const assinatura = await AcaoAssinaturas.query()
                .where("id_acao", acao.id)
                .where("id_cim", auth.user.id_cim)
                .first();

            if (assinatura) {
                return response.status(403).send({ response: "error", message: "Sua assinatura já está presente!" });
            }

            // Registrar assinatura
            const data = {
                id_acao: acao.id,
                id_cim: auth.user.id_cim
            }

            await AcaoAssinaturas.create(data);
            return response.status(200).send({ response: "success", message: "Sua assinatura foi registrada!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Registrar parecer da comissão encaminhada */
    async comissaoParecer({ auth, params, request, response }) {
        try {
            // A ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(400).send({ response: "error", message: "Ação inválida!" });
            }

            // O tipo da ação é proposta ou emenda?
            if (!["proposta", "emenda"].includes(acao.nm_tipo)) {
                return response.status(400).send({ response: "error", message: "Ação exclusiva para proposta ou emenda!" });
            }

            // O status atual da ação está em comissão?
            if (acao.ds_status_atual !== "comissao") {
                return response.status(400).send({ response: "error", message: "Não é possível enviar parecer fora da comissão!" });
            }

            // O usuário é Presidente de alguma comissão encaminhada?
            const comissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();
            let comissao = { id: null, presidente: false }

            await Promise.all(comissoesEncaminhadas.toJSON().map(async (comissaoEncaminhada) => {
                const isUserPresidenteComissao = await checkIsUserPresidenteComissao(comissaoEncaminhada.id_comissao, auth);

                if (isUserPresidenteComissao) {
                    comissao.id = comissaoEncaminhada.id_comissao;
                    comissao.presidente = true;
                }
            }));

            if (!comissao.presidente) {
                return response.status(403).send({ response: "error", message: "Ação exclusiva para o Presidente da comissão encaminhada!" });
            }

            // Enviar parecer para a comissão que o usuario é presidente
            const data = {
                ds_parecer: request.input("parecer")
            }

            if (!["aprovado", "reprovado"].includes(data.ds_parecer)) {
                return response.status(400).send({ response: "error", message: "Parecer inválido! Apenas 'aprovado' ou 'reprovado'!" });
            }

            await AcaoComissoesEncaminhadas.query()
                .where("id_acao", acao.id)
                .where("id_comissao", comissao.id)
                .update(data);

            return response.status(200).send({ response: "success", message: "Parecer enviado!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Registrar votos do plenário */
    async plenarioVotos({ auth, params, request, response }) {
        try {
            // A ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(400).send({ response: "error", message: "Ação inválida!" });
            }

            // O tipo da ação é proposta ou emenda?
            if (!["proposta", "emenda"].includes(acao.nm_tipo)) {
                return response.status(400).send({ response: "error", message: "Ação exclusiva para proposta ou emenda!" });
            }

            // O usuário é Presidente?
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            if (!isUserPresidente) {
                return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente!" });
            }

            // Enviar votos
            const data = {
                id_acao: acao.id,
                nr_votos_a_favor: request.input("aFavor"),
                nr_votos_contra: request.input("contra"),
                nr_votos_abstencao: request.input("abstencao")
            }

            await AcaoPlenarioVotos.create(data);

            return response.status(200).send({ response: "success", message: "Votação registrada!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Remover uma ação e todas dependências */
    async destroy({ params, response }) {
        try {
            // A ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(400).send({ response: "error", message: "Ação inválida!" });
            }

            // A ação ainda está ativa?
            if (acao.ic_ativo) {
                return response.status(400).send({ response: "error", message: "Não é possível remover uma ação em andamento!" });
            }


            await acao.delete();

            const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();
            if (acaoProposta) {
                await acaoProposta.delete();
            }

            const acaoEmenda = await AcaoEmenda.query().where("id_acao", acao.id).first();
            if (acaoEmenda) {
                await acaoEmenda.delete();
            }

            const acaoLicenca = await AcaoLicenca.query().where("id_acao", acao.id).first();
            if (acaoLicenca) {
                await acaoLicenca.delete();
            }

            const acaoRenuncia = await AcaoRenuncia.query().where("id_acao", acao.id).first();
            if (acaoRenuncia) {
                await acaoRenuncia.delete();
            }

            const acaoAssinaturas = await AcaoAssinaturas.query().where("id_acao", acao.id).fetch();
            if (acaoAssinaturas) {
                await Promise.all(acaoAssinaturas.toJSON().map(async (assinatura) => {
                    await assinatura.delete();
                }));
            }

            const acaoComissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();
            if (acaoComissoesEncaminhadas) {
                await Promise.all(acaoComissoesEncaminhadas.toJSON().map(async (comissaoEncaminhada) => {
                    await comissaoEncaminhada.delete();
                }));
            }

            const acaoPlenarioVotos = await AcaoPlenarioVotos.query().where("id_acao", acao.id).first();
            if (acaoPlenarioVotos) {
                await acaoPlenarioVotos.delete();
            }

            const acaoDocs = await AcaoDocs.query().where("id_acao", acao.id).fetch();
            if (acaoDocs) {
                const acaoPath = `uploads/acoes/${acao.id}`;

                // Apagar cada arquivo da pasta
                await Promise.all(acaoDocs.toJSON().map(async (doc) => {
                    const docPath = Helpers.tmpPath(`${acaoPath}/docs/${doc.nm_doc_file}`);
                    const fileExists = await Drive.exists(docPath);

                    if (fileExists) {
                        await Drive.delete(docPath);
                    }

                    await doc.delete();
                }));

                // Apagar pasta da ação
                const AcaoFolderPath = Helpers.tmpPath(acaoPath)
                const folderExists = await Drive.exists(AcaoFolderPath);

                if (folderExists) {
                    await Drive.delete(AcaoFolderPath);
                }
            }

            return response.status(200).send({ response: "success", message: "Ação excluída!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }
}

module.exports = AcaoController;