'use strict';

const { checkIsUserPresidenteComissao, checkIsUserPresidente } = require('../../Functions/RestricaoDeAcessos');
const Comissao = use('App/Models/Comissao');
const ComissaoUsers = use('App/Models/ComissaoUsers');
const UserData = use('App/Models/UserData');
const User = use('App/Models/User');
const Acao = use('App/Models/Acoes/Acao');
const AcaoComissoesEncaminhadas = use('App/Models/Acoes/AcaoComissoesEncaminhadas');

class ComissaoController {

    /* Mostrar dados de todas as comissões */
    async index({ auth, response }) {
        try {
            // O usuário logado é o Presidente?
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            // Listar todas comissões ativas em ordem alfabetica
            const comissoes = await Comissao.query()
                .select("id", "nm_comissao", "ic_ativo")
                .where(isUserPresidente ? {} : { "ic_ativo": 1 })
                .orderBy("nm_comissao", "asc")
                .fetch();

            const comissoesData = await Promise.all(comissoes.rows.map(async (comissao) => {
                // Listar todos os membros da comissao selecionada + mostrar o presidente em primeiro
                const comissaoUsers = await ComissaoUsers.query()
                    .select("id_comissao", "id_cim", "ic_presidente")
                    .where("id_comissao", comissao.id)
                    .orderBy("ic_presidente", "desc")
                    .fetch();

                const membros = [];

                // Para cada 'id_cim' encontrado na comissão inserir os dados deste usuario
                for (const comissaoUser of comissaoUsers.rows) {
                    // Obter dados desse "id_cim" na tabela userData
                    const userData = await UserData.findBy("id_cim", comissaoUser.id_cim);

                    if (userData) {
                        const membro = {
                            cim: userData.id_cim,
                            nome: userData.nm_pessoa,
                            presidente: comissaoUser.ic_presidente === 1 // Converte pra booleando
                        }

                        if (membro.presidente) {
                            // Adiciona o presidente no início da lista
                            membros.unshift(membro);
                        }
                        else {
                            membros.push(membro);
                        }
                    }
                }

                // Ordena todos membros pelo nome em ordem alfabética (exceto o Presidente)
                const todosMembros = membros.filter(membro => !membro.presidente);
                todosMembros.sort((a, b) => a.nome.localeCompare(b.nome));

                // Retorna a lista ordenada com o presidente no início
                return {
                    id: comissao.id,
                    nome: comissao.nm_comissao,
                    ativa: comissao.ic_ativo === 1,
                    membros: [...membros.filter(membro => membro.presidente), ...todosMembros]
                }
            }));

            return response.status(200).send(comissoesData);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Mostrar dados de uma comissão */
    async show({ params, response }) {
        try {
            // Procurar comissão pelo ID
            const comissao = await Comissao.query()
                .where("id", params.id_comissao)
                .first();

            // A comissão existe?
            if (!comissao) {
                return response.status(404).send({ response: "error", message: "Comissão não encontrada!" });
            }

            // Procurar usuários dessa comissão
            const comissaoUsers = await ComissaoUsers.query()
                .select("id_cim", "ic_presidente")
                .where("id_comissao", params.id_comissao)
                .orderBy("ic_presidente", "desc")
                .fetch();

            let membros = [];

            // Adicionar usuarios a comissão
            if (comissaoUsers) {
                // Para cada 'id_cim' encontrado na comissão inserir os dados deste usuario
                for (const comissaoUser of comissaoUsers.rows) {
                    // Obter dados desse "id_cim" na tabela userData
                    const userData = await UserData.findBy("id_cim", comissaoUser.id_cim);

                    if (userData) {
                        const membro = {
                            cim: userData.id_cim,
                            nome: userData.nm_pessoa,
                            presidente: comissaoUser.ic_presidente === 1 // Converte pra booleando
                        }

                        membros.push(membro);
                    }
                }
            }

            const comissaoData = {
                id: comissao.id,
                nome: comissao.nm_comissao,
                ativa: comissao.ic_ativo === 1,
                membros: membros
            }

            return response.status(200).send(comissaoData);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Criar comissão */
    async store({ auth, request, response }) {
        try {
            // O usuário logado é o Presidente?
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            if (!isUserPresidente) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente!" });
            }


            const data = {
                ic_ativo: 1,
                ...request.only(["nm_comissao"])
            }

            // O nome escolhido para essa comissão já existe?
            const comissao = await Comissao.query().where("nm_comissao", data.nm_comissao).first();

            if (comissao) {
                if (comissao.nm_comissao) {
                    return response.status(409).send({ response: "error", message: "Comissão já existente!", details: comissao });
                }
            }

            const newComissao = await Comissao.create(data);

            if (!newComissao) {
                return response.status(422).send({ response: "error", message: "Não foi possível criar a comissão!" });
            }

            return response.status(200).send({ response: "success", message: "Nova comissão criada!", details: newComissao });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Adicionar usuário a comissão */
    async addUser({ auth, params, request, response }) {
        try {
            // O usuário logado é Presidente ou Presidente da comissão?
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserPresidenteComissao = await checkIsUserPresidenteComissao(params.id_comissao, auth);

            if (!isUserPresidente && !isUserPresidenteComissao) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva dos Presidentes!" });
            }

            const data = {
                id_comissao: params.id_comissao,
                ic_presidente: 0,
                ...request.only(["id_cim"])
            }

            // A comissão existe?
            const comissao = await Comissao.query().where("id", data.id_comissao).first();

            if (!comissao) {
                return response.status(404).send({ response: "error", message: "Comissão não encontrada!" });
            }

            // O usuário "id_cim" existe?
            const user = await User.query().where("id_cim", data.id_cim).first();

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
            }

            // O usuário "id_cim" já está em outra Comissão?
            const userInComissao = await ComissaoUsers.query()
                .where("id_cim", data.id_cim)
                .first();

            if (userInComissao) {
                const comissao = await Comissao.query().where("id", userInComissao.id_comissao).first();
                return response.status(409).send({ response: "error", message: `Deputado já pertence à ${comissao.nm_comissao}` });
            }

            const comissaoAddUser = await ComissaoUsers.create(data);

            if (!comissaoAddUser) {
                return response.status(422).send({ response: "error", message: "Não foi possível adicionar usuário a comissão!" });
            }

            return response.status(200).send({ response: "success", message: "Deputado adicionado a comissão!", details: comissaoAddUser });

        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Adicionar usuário como Presidente */
    async addPresidente({ auth, params, request, response }) {
        try {
            // O usuário logado é Presidente ou Presidente da comissão?
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserPresidenteComissao = await checkIsUserPresidenteComissao(params.id_comissao, auth);

            if (!isUserPresidente && !isUserPresidenteComissao) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva dos Presidentes!" });
            }


            const data = {
                id_comissao: params.id_comissao,
                ic_presidente: 1,
                ...request.only(["id_cim"])
            }

            // A comissão existe?
            const comissao = await Comissao.query().where("id", data.id_comissao).first();

            if (!comissao) {
                return response.status(404).send({ response: "error", message: "Comissão não encontrada!" });
            }

            // O usuário "id_cim" existe?
            const user = await User.query().where("id_cim", data.id_cim).first();

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
            }

            // O usuário "id_cim" já está em alguma Comissão? Ignorar se for a mesma
            const userInComissao = await ComissaoUsers.query().where("id_cim", data.id_cim).first();

            if (userInComissao && userInComissao.id_comissao !== data.id_comissao) {
                const comissao = await Comissao.query().where("id", userInComissao.id_comissao).first();
                return response.status(409).send({ response: "error", message: `Deputado já pertence à ${comissao.nm_comissao}` });
            }

            // A comissão já tem um Presidente?
            const presidenteComissao = await ComissaoUsers.query()
                .where({
                    id_comissao: data.id_comissao,
                    ic_presidente: 1
                })
                .first();

            if (presidenteComissao) {
                // Finalizar mandato do Presidente atual
                await ComissaoUsers.query().where("id_cim", presidenteComissao.id_cim).update({ ic_presidente: 0 });
            }

            // O usuário "CIM" já é membro?
            if (userInComissao && userInComissao.id_comissao === data.id_comissao) {

                // Nomear membro como Presidente
                await ComissaoUsers.query().where("id_cim", userInComissao.id_cim).update({ ic_presidente: 1 });
            }
            else {
                // Adicionar membro e nomear como Presidente
                await ComissaoUsers.create(data);
            }

            return response.status(200).send({ response: "success", message: "Novo Presidente nomeado à comissão!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Atualizar Nome da comissão */
    async updateNome({ auth, params, request, response }) {
        try {
            // O usuário logado é Presidente ou Presidente da comissão?
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserPresidenteComissao = await checkIsUserPresidenteComissao(params.id_comissao, auth);

            if (!isUserPresidente && !isUserPresidenteComissao) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva dos Presidentes!" });
            }


            const data = request.only(["nm_comissao"]);

            // A comissão existe?
            const comissaoExists = await Comissao.query().where("id", params.id_comissao).first();

            if (!comissaoExists) {
                return response.status(404).send({ response: "error", message: "Comissão não encontrada!" });
            }

            if (!data.nm_comissao) {
                return response.status(204).send({ response: "error", message: "Nenhum dado informado!" });
            }

            // Renomear comissão
            if (data.nm_comissao !== undefined) {
                // O nome escolhido para essa comissão já existe?
                const comissao = await Comissao.query().where("nm_comissao", data.nm_comissao).first();

                if (comissao) {
                    if (comissao.nm_comissao) {
                        return response.status(409).send({ response: "error", message: "Comissão com esse nome já existente!", details: comissao });
                    }
                }

                const setNomeComissao = await Comissao.query()
                    .where("id", params.id_comissao)
                    .update({ nm_comissao: data.nm_comissao });

                if (!setNomeComissao) {
                    return response.status(422).send({ response: "error", message: "Não foi possível renomear a comissão!" });
                }
            }

            return response.status(200).send({ response: "success", message: "Nome da Comissão atualizada!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Atualizar status para ativo ou inativo */
    async updateAtivo({ auth, params, response }) {
        try {
            // O usuário logado é Presidente ou Presidente da comissão?
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserPresidenteComissao = await checkIsUserPresidenteComissao(params.id_comissao, auth);

            if (!isUserPresidente && !isUserPresidenteComissao) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva dos Presidentes!" });
            }

            // A comissão existe?
            const comissaoExists = await Comissao.query().where("id", params.id_comissao).first();

            if (!comissaoExists) {
                return response.status(404).send({ response: "error", message: "Comissão não encontrada!" });
            }

            if (!["true", "false"].includes(params.ic_ativo)) {
                return response.status(400).send({ response: "error", message: "Parametro inválido!" });
            }

            // Desativar comissão
            if (params.ic_ativo === "false") {

                // A comissão está em ações pendentes?
                const acoesPendentes = await Acao.query().where("ic_ativo", 1).where("ds_status_atual", "comissao").fetch();

                if (acoesPendentes && acoesPendentes.rows.length > 0) {
                    let comissaoEncontrada = false;

                    await Promise.all(acoesPendentes.toJSON().map(async (acao) => {
                        const comissao = await AcaoComissoesEncaminhadas.query().where("id_acao", acao.id).where("id_comissao", params.id_comissao).first();

                        if (comissao) {
                            comissaoEncontrada = true;
                        }
                    }))

                    if (comissaoEncontrada) {
                        return response.status(400).send({ response: "error", message: "Existem ações em andamento que dependem desta comissão!" });
                    }
                }
            }

            const setComissao = await Comissao.query()
                .where("id", params.id_comissao)
                .update({ ic_ativo: params.ic_ativo === "true" ? 1 : 0 });

            if (!setComissao) {
                return response.status(422).send({ response: "error", message: "Não foi possível alterar a atividade da comissão!" });
            }

            return response.status(200).send({ response: "success", message: params.ic_ativo === "true" ? "Comissão ativada!" : "Comissão inativada!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Remover usuário da comissão */
    async destroyUser({ auth, params, response }) {
        try {
            // O usuário logado é Presidente ou Presidente da comissão?
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserPresidenteComissao = await checkIsUserPresidenteComissao(params.id_comissao, auth);

            if (!isUserPresidente && !isUserPresidenteComissao) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva dos Presidentes!" });
            }

            // O usuário "id_cim" existe?
            const user = await User.query().where("id_cim", params.id_cim).first();

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
            }

            // Procurar usuario "id_cim" em alguma comissão
            const comissaoUser = await ComissaoUsers.query().where("id_cim", params.id_cim).first();

            if (!comissaoUser) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado em nenhuma comissão!" });
            }

            // Remover usuario "id_cim" da comissão
            const comissaoRemoveUser = await comissaoUser.delete();

            if (!comissaoRemoveUser) {
                return response.status(422).send({ response: "error", message: "Não foi possível remover usuário da comissão!" });
            }

            return response.status(200).send({ response: "success", message: "Deputado removido da comissão!", details: comissaoRemoveUser });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }
}

module.exports = ComissaoController;