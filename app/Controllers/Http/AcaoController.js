'use strict';

const { v4: newUuid } = require('uuid');
const { checkIsSameUser, checkIsUserPresidente, checkIsUserPresidenteComissao } = require('../../Functions/RestricaoDeAcessos');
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

// Descartar?
const Hash = use('Hash'); // Criptografia
const User = use('App/Models/User');
const UserData = use('App/Models/UserData');
const UserHistory = use('App/Models/UserHistory');


class AcaoController {

    /* Mostrar todas as ações com filtros */
    async index({ auth, params, response }) {
        try {
            const acaoStatusAtual = params.ds_status_atual;

            // Status existe?
            if (!["pendente", "redacao", "pauta", "comissao", "plenario", "concluido"].includes(acaoStatusAtual)) {
                return response.status(400).send({ response: "error", message: "Filtro inválido" });
            }

            // Mostrar todas ações em ordem de ultima atualização
            const acoes = await Acao.query().orderBy('updated_at', 'desc').fetch();

            if (!acoes) {
                return response.status(404).send({ response: "warning", message: "Nenhuma ação encontrada" });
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
                    acaoTitulo = "emenda a projeto";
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
                if (acao.ds_status_atual === acaoStatusAtual &&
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
                return response.status(422).send({ response: "error", message: "Não foi possível listar ações" });
            }

            // Organizar resultado por ultima atualização
            data.sort((a, b) => new Date(b.dataDeAtualizacao) - new Date(a.dataDeAtualizacao));

            return response.status(200).send(data);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Mostrar todas ações de um usuario */
    async indexUserOnly({ auth, params, response }) {
        /// Mostrar minhas ações (as que eu sou autor)
        /// Mostrar ações que denpendem de mim (autor, presidente, presidente da comissao)
    }

    /* Mostrar uma ação */
    async show({ auth, params, response }) {
        try {
            // O ID da ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(404).send({ response: "error", message: "Ação inválida" });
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
                    return response.status(404).send({ response: "error", message: "Proposta ausente" });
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
                    // Para cada 'id_comissao' encontrado na tabela, buscar nome dessa 'id_comissao' na tabela comissao
                    const comissoesEncaminhadas = await Promise.all(acaoComissoesEncaminhadas.toJSON().map(async (comissaoEncaminhada) => {
                        const comissao = await Comissao.query().select("nm_comissao").where("id", comissaoEncaminhada.id_cim).first();

                        return {
                            id: comissaoEncaminhada.id,
                            nome: comissao.nm_comissao,
                            parecer: comissaoEncaminhada.parecer ?? ""
                        }
                    }));

                    if (comissoesEncaminhadas.length) {
                        conteudoProposta.comissoesEncaminhadas = comissoesEncaminhadas;
                    }
                }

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

                    if (conteudoProposta.length) {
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
                    return response.status(404).send({ response: "error", message: "Emenda ausente" });
                }

                // Buscar dados de cada tabela pelo ID da ação
                const acaoEmendaTipo = await AcaoEmendaTipo.query().where("nm_tipo", acaoEmenda.nm_tipo).first();
                const acaoComissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();
                const acaoPlenarioVotos = await AcaoPlenarioVotos.query().where("id_acao", acao.id).first();

                // Caso for encontrado dados em cada tabela, inseri-los em objetos
                data.titulo = "emenda a projetos"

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
                        const comissao = await Comissao.query().select("nm_comissao").where("id", comissaoEncaminhada.id_cim).first();

                        return {
                            id: comissaoEncaminhada.id,
                            nome: comissao.nm_comissao,
                            parecer: comissaoEncaminhada.parecer ?? ""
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
                    return response.status(403).send({ response: "error", message: "Permição negada" });
                }

                // Pedido de Licença 
                if (acaoTipo === "licenca") {
                    // A ação existe?
                    const acaoLicenca = await AcaoLicenca.query().where("id_acao", acao.id).first();

                    if (!acaoLicenca) {
                        return response.status(404).send({ response: "error", message: "Pedido de licença ausente" });
                    }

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
                        return response.status(404).send({ response: "error", message: "Pedido de renúncia ausente" });
                    }

                    data.conteudoRenuncia = { textoFormal: acaoRenuncia.ds_motivo }
                }
            }

            return response.status(200).send(data);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }

    /* Criar um tipo de Ação */
    async store({ auth, params, request, response }) {
        try {
            const acaoTipo = params.nm_tipo;
            const uuid = newUuid();

            const newAcaoTipo = async (data, table) => {
                const newAcao = await table.create(data);
                return newAcao;
            }

            // A ação tem esses tipos no parametro?
            if (!["proposta", "emenda", "licenca", "renuncia"].includes(acaoTipo)) {
                return response.status(400).send({ response: "error", message: "Ação inválida" });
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
                const idProposta = await Acao.query().where("id", data.ememnda.id_acao_da_proposta).first();

                if (!idProposta) {
                    return response.status(400).send({ response: "error", message: "Proposta inválida" });
                }

                // A proposta aceita emendas?
                const propostaAceitaEmendas = await AcaoProposta.query()
                    .where("id_acao", data.ememnda.id_acao_da_proposta)
                    .where("ic_aceitar_emenda", 1)
                    .first();

                if (!propostaAceitaEmendas) {
                    return response.status(400).send({ response: "error", message: "Proposta não aceita emendas" });
                }

                await newAcaoTipo(data.ememnda, AcaoEmenda);
            }


            // --- Ação de Pedidos --- 
            if (acaoTipo === "licenca" || acaoTipo === "renuncia") {

                // O pedido ainda está pendente?
                const acaoPendente = await Acao.query()
                    .where("nm_tipo", acaoTipo)
                    .where("ds_status_atual", "pendente")
                    .where("id_cim_autor", data.acao.id_cim_autor)
                    .first();

                if (acaoPendente) {
                    return response.status(422).send({ response: "error", message: "Pedido ainda pendente" });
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

            return response.status(200).send({ response: "sucess", message: "Ação criada com sucesso", details: data });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Atualizar dados e status de uma ação  */
    async update({ auth, params, request, response }) {
        try {
            // O ID da ação existe?
            const acao = await Acao.query().where("id", params.id_acao).first();

            if (!acao) {
                return response.status(400).send({ response: "error", message: "Ação inválida" });
            }

            // O status existe?
            const acaoStatus = params.new_status;

            if (!["autor", "redacao", "pauta", "comissao", "plenario", "concluido"].includes(acaoStatus)) {
                return response.status(400).send({ response: "error", message: "Status inválido" });
            }

            // Qual o status atual da ação?
            const acaoStatusAtual = acao.ds_status_atual;

            // O usuário logado é o autor da ação ou Presidente?
            const isUser = await checkIsSameUser(acao.id_cim_autor, auth, response);
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            // Qual é o tipo da ação?
            const acaoTipo = acao.nm_tipo;


            // --- Ação de Proposta --- 
            if (acaoTipo === "proposta") {
                // A proposta existe?
                const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();

                if (!acaoProposta) {
                    return response.status(404).send({ response: "error", message: "Proposta ausente" });
                }

                // Enviar ajuste para o autor (Ação do Presidente)
                if (acaoStatus === "autor") {
                    // Só pode atualizar o status para "autor" se o atual for "redacao"
                    if (acaoStatusAtual !== "redacao") {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para o autor fora da redação" });
                    }

                    if (!isUserPresidente) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente" });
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

                    return response.status(200).send({ response: "sucess", message: "Ação atualizada" });
                }

                // Enivar ação para redação de análise do Presidente (Ação do Autor)
                if (acaoStatus === "redacao") {
                    // Só pode atualizar o status para "redacao" se o atual for "autor"
                    if (acaoStatusAtual !== "autor") {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para redação se não estiver com o autor" });
                    }

                    if (!isUser) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do autor" });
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

                    return response.status(200).send({ response: "sucess", message: "Ação atualizada" });
                }

                // Enviar ação para a pauta (Ação do Presidente)
                if (acaoStatus === "pauta") {
                    // Só pode atualizar o status para "pauta" se o atual for "redação" ou ele mesmo
                    if (!["redacao", "pauta"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para pauta se não estiver em redação" });
                    }

                    // Aprovar a ação de redação para pauta (Presidente)
                    if (acaoStatusAtual === "redacao") {
                        if (!isUserPresidente) {
                            return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente" });
                        }

                        const data = {
                            ds_status_atual: acaoStatus
                        }

                        await Acao.query().where("id", acao.id).update(data);
                        return response.status(200).send({ response: "sucess", message: "Ação atualizada" });
                    }

                    // Registrar uma assinatura (Todos usuários exceto o autor)
                    if (acaoStatusAtual === "pauta") {
                        if (isUser) {
                            return response.status(403).send({ response: "error", message: "O autor não pode assinar sua própria ação" });
                        }

                        // O usuário ja assinou?
                        const assinatura = await AcaoAssinaturas.query()
                            .where("id_acao", acao.id)
                            .where("id_cim", auth.user.id_cim)
                            .first();

                        if (assinatura) {
                            return response.status(403).send({ response: "error", message: "Assinatura já registrada" });
                        }

                        const data = {
                            id_acao: acao.id,
                            id_cim: auth.user.id_cim
                        }

                        await AcaoAssinaturas.create(data);
                        return response.status(200).send({ response: "sucess", message: "Assinatura registrada" });
                    }
                }

                // Enviar ação para uma ou mais comissões (Ação do Presidente)
                if (acaoStatus === "comissao") {
                    // Só pode atualizar o status para "comissão" se o atual for "pauta" ou ele mesmo
                    if (!["pauta", "comissao"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para comissão se não estiver em pauta" });
                    }

                    // A ação tem o mínimo de assinaturas? 
                    let assinaturas = 0;
                    const acaoAssinaturas = await AcaoAssinaturas.query().where("id_acao", acao.id).fetch();
                    await Promise.all(acaoAssinaturas.toJSON().map(() => {
                        assinaturas++
                    }));

                    const acaoProposta = await AcaoProposta.query().where("id_acao", acao.id).first();
                    const acaoPropostaTipo = await AcaoPropostaTipo.query().where("nm_tipo", acaoProposta.nm_tipo).first();
                    const assinaturasNecessarias = acaoPropostaTipo.nr_assinaturas_necessarias;

                    if (assinaturas < assinaturasNecessarias) {
                        return response.status(400).send({ response: "error", message: "Quantidade de assinaturas abaixo do mínimo" });
                    }

                    // Sou o Presidente?
                    if (!isUserPresidente) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente" });
                    }

                    // A comissão existe?
                    const id_comissao = request.input("id_comissao");
                    const comissao = await Comissao.query().select("id").where("id", id_comissao).first();

                    if (!comissao) {
                        return response.status(404).send({ response: "error", message: "Comissão não encontrada" });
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

                    return response.status(200).send({ response: "sucess", message: "Encaminhado para a comissão" });
                }

                // Enviar ação para o plenário (Ação do Presidente)
                if (acaoStatus === "plenario") {
                    // Só pode atualizar o status para "plenario" se o atual for "comissao" ou ele mesmo
                    if (acaoStatusAtual === "comissao") {
                        return response.status(400).send({ response: "error", message: "Não é possível alterar o status para plenário se não estiver em comissão" });
                    }

                    // Todas comissões deram seu parecer?
                    let pareceres = 0;
                    let todasComissoesEncaminhadas = 0;

                    const comissoesEncaminhadas = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).fetch();
                    await Promise.all(comissoesEncaminhadas.toJSON().map((comissaoEncaminhada) => {
                        if (comissaoEncaminhada.ds_parecer !== "") {
                            pareceres++;
                        }
                        todasComissoesEncaminhadas++;
                    }));

                    if (pareceres < todasComissoesEncaminhadas) {
                        return response.status(400).send({ response: "error", message: "Aguarde todas as comissões enviarem seu parecer" });
                    }

                    // Existem emendas pendentes?
                    if (acaoProposta.ic_aceitar_emenda) {
                        let emendasPendentes = 0;
                        let todasEmendas = 0;

                        const emendas = await AcaoEmenda.query().select("id_acao").where("id_acao_da_proposta", acao.id).fetch();
                        await Promise.all(emendas.toJSON().map(async (emenda) => {
                            const acao = await Acao.query().select("ic_ativo").where("id", emenda.id_acao).first();
                            if (acao.ic_ativo) {
                                emendasPendentes++;
                            }
                            todasEmendas++;
                        }));

                        if (emendasPendentes < todasEmendas) {
                            return response.status(400).send({ response: "error", message: "Aguarde todas as emendas serem concluídas" });
                        }
                    }

                    // Sou o Presidente?
                    if (!isUserPresidente) {
                        return response.status(403).send({ response: "error", message: "Ação exclusiva do Presidente" });
                    }

                    // Encaminhar para o plenário
                    const data = {
                        ds_status_atual: acaoStatus
                    }

                    await Acao.query().where("id", acao.id).update(data);
                    return response.status(200).send({ response: "sucess", message: "Encaminhado para o plenário" });
                }

                // Finalizar a ação (Ação do Presidente)
                if (acaoStatus === "concluido") {
                    // Status final é valido?
                    const statusFinal = request.input("statusFinal");

                    if (!["aprovado", "reprovado"].includes(statusFinal)) {
                        return response.status(400).send({ response: "error", message: "Status final inválido" });
                    }

                    // Se finalizar ação com o status atual em...
                    if (statusFinal === "aprovado" && ["autor", "redacao", "pauta", "comissao"].includes(acaoStatusAtual)) {
                        return response.status(400).send({ response: "error", message: "Não é possível aprovar ação antes do plenário" });
                    }

                    const data = {
                        ic_ativo: 0,
                        ds_status_atual: acaoStatus,
                        ds_status_final: statusFinal
                    }

                    await Acao.query().where("id", acao.id).update(data);
                    return response.status(200).send({ response: "sucess", message: "Ação concluída", details: data });
                }
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* -----Desativar usuario */
    async disable({ params, request, response }) {
    }
}

module.exports = AcaoController