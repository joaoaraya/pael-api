'use strict';

// Dados e funções para estas tabelas
const Comissao = use('App/Models/Comissao');
const ComissaoUsers = use('App/Models/ComissaoUsers');
const UserData = use('App/Models/UserData');
const User = use('App/Models/User');

class ComissaoController {

    /* Mostrar dados de todas as comissões */
    async index({ response }) {
        try {
            // Listar todas comissões ativas em ordem alfabetica
            const comissoes = await Comissao.query()
                .select("id", "nm_comissao")
                .where("ic_ativo", 1)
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

                        membros.push(membro);
                    }
                }

                return {
                    id: comissao.id,
                    nome: comissao.nm_comissao,
                    membros: membros
                };
            }));

            return response.status(200).send(comissoesData);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Mostrar dados de uma comissão */
    async show({ params, response }) {
        try {
            // Procurar comissão pelo ID
            const comissao = await Comissao.query()
                .select("id", "nm_comissao")
                .where("id", params.id_comissao)
                .first();

            // A comissão existe?
            if (!comissao) {
                return response.status(404).send({ response: "error", message: "Comissão não encontrada" });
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
                membros: membros
            }

            return response.status(200).send(comissaoData);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }

    /* Criar comissão */
    async store({ request, response, auth }) {
        try {
            // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }

            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;

            if (isUserPresidente) {
                const data = {
                    ic_ativo: 1,
                    ...request.only(["nm_comissao"])
                }

                // O nome escolhido para essa comissão já existe?
                const comissao = await Comissao.query().where("nm_comissao", data.nm_comissao).first();

                if (comissao) {
                    if (comissao.nm_comissao) {
                        return response.status(409).send({ response: "error", message: "Comissão já existente", details: comissao });
                    }
                }

                const newComissao = await Comissao.create(data);

                if (!newComissao) {
                    return response.status(422).send({ response: "error", message: "Não foi possível criar a comissão" });
                }

                return response.status(200).send({ response: "sucess", message: "Comissão criada com sucesso", details: newComissao });
            }

            return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Adicionar usuário a comissão */
    async addUser({ request, response, params, auth }) {
        try {
            //--- Processo para saber se o usuario autenticado é Presidente da comissão ---//

            // Pesquisar "id_cim" na tabela de usuarios
            const userPresidenteComissao = await ComissaoUsers.query()
                .where("id_comissao", params.id_comissao)
                .where("ic_presidente", 1)
                .first();

            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente da Comissão (se houver um)
            const isUserPresidenteComissao = userPresidenteComissao ?
                auth.user.id_cim === userPresidenteComissao.id_cim : false;


            //--- Processo para saber se o usuario autenticado é presidente ---//

            // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }
            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;


            if (isUserPresidenteComissao || isUserPresidente) {
                const data = {
                    id_comissao: params.id_comissao,
                    ...request.only(["id_cim", "ic_presidente"])
                }

                // A comissão existe?
                const comissao = await Comissao.query().where("id", data.id_comissao).first();

                if (!comissao) {
                    return response.status(404).send({ response: "error", message: "Comissão não encontrada" });
                }

                // O usuário "id_cim" existe?
                const user = await User.query().where("id_cim", data.id_cim).first();

                if (!user) {
                    return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
                }

                // O usuário "id_cim" já está em outra Comissão?
                const userInComissao = await ComissaoUsers.query()
                    .where("id_cim", data.id_cim)
                    .first();

                if (userInComissao) {
                    const comissao = await Comissao.query().where("id", userInComissao.id_comissao).first();

                    return response.status(409).send({ response: "error", message: `Usuário já pertence à ${comissao.nm_comissao}` });
                }

                // A comissão já tem um presidente?
                if (data.ic_presidente === 1) {
                    const presidenteComissao = await ComissaoUsers.query()
                        .where({
                            id_comissao: params.id_comissao,
                            ic_presidente: 1
                        })
                        .fetch();

                    if (presidenteComissao.rows.length > 0) {
                        return response.status(409).send({ response: "error", message: "A comissão já possui um Presidente", details: presidenteComissao });
                    }
                }

                const comissaoAddUser = await ComissaoUsers.create(data);

                if (!comissaoAddUser) {
                    return response.status(422).send({ response: "error", message: "Não foi possível adicionar usuário a comissão" });
                }

                return response.status(200).send({ response: "sucess", message: "Usuário adicionado a comissão", details: comissaoAddUser });
            }

            return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Atualizar dados da comissão */
    async update({ params, request, response, auth }) {
        try {
            //--- Processo para saber se o usuario autenticado é Presidente da comissão ---//

            // Pesquisar "id_cim" na tabela de usuarios
            const userPresidenteComissao = await ComissaoUsers.query()
                .where("id_comissao", params.id_comissao)
                .where("ic_presidente", 1)
                .first();

            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente da Comissão (se houver um)
            const isUserPresidenteComissao = userPresidenteComissao ?
                auth.user.id_cim === userPresidenteComissao.id_cim : false;


            //--- Processo para saber se o usuario autenticado é presidente ---//

            // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }
            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;


            if (isUserPresidenteComissao || isUserPresidente) {
                const data = request.only(["nm_comissao", "ic_ativo"]);

                // A comissão existe?
                const comissaoExists = await Comissao.query().where("id", params.id_comissao).first();

                if (!comissaoExists) {
                    return response.status(404).send({ response: "error", message: "Comissão não encontrada" });
                }

                // Renomear comissão
                if (data.nm_comissao !== undefined) {
                    // O nome escolhido para essa comissão já existe?
                    const comissao = await Comissao.query().where("nm_comissao", data.nm_comissao).first();

                    if (comissao) {
                        if (comissao.nm_comissao) {
                            return response.status(409).send({ response: "error", message: "Comissão com esse nome já existente", details: comissao });
                        }
                    }

                    const setNomeComissao = await Comissao.query()
                        .where("id", params.id_comissao)
                        .update({ nm_comissao: data.nm_comissao });

                    if (!setNomeComissao) {
                        return response.status(422).send({ response: "error", message: "Não foi possível renomear a comissão" });
                    }
                }

                // Ativar ou desativar comissão
                if (data.ic_ativo !== undefined) {
                    const setComissao = await Comissao.query()
                        .where("id", params.id_comissao)
                        .update({ ic_ativo: data.ic_ativo });

                    if (!setComissao) {
                        return response.status(422).send({ response: "error", message: "Não foi possível alterar a atividade da comissão" });
                    }
                }

                if (!data.ic_ativo && !data.nm_comissao) {
                    return response.status(204).send({ response: "error", message: "Nenhum dado informado" });
                }

                return response.status(200).send({ response: "sucess", message: "Comissão atualizada com sucesso" });
            }

            return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Remover usuário da comissão */
    async destroyUser({ params, auth, response }) {
        try {
            //--- Processo para saber se o usuario autenticado é Presidente da comissão ---//

            // Pesquisar "id_cim" na tabela de usuarios
            const userPresidenteComissao = await ComissaoUsers.query()
                .where("id_comissao", params.id_comissao)
                .where("ic_presidente", 1)
                .first();

            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente da Comissão (se houver um)
            const isUserPresidenteComissao = userPresidenteComissao ?
                auth.user.id_cim === userPresidenteComissao.id_cim : false;


            //--- Processo para saber se o usuario autenticado é presidente ---//

            // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }
            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;


            if (isUserPresidenteComissao || isUserPresidente) {
                // O usuário "id_cim" existe?
                const user = await User.query().where("id_cim", params.id_cim).first();

                if (!user) {
                    return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
                }

                // Procurar usuario "id_cim" em alguma comissão
                const comissaoUser = await ComissaoUsers.query().where("id_cim", params.id_cim).first();

                if (!comissaoUser) {
                    return response.status(404).send({ response: "error", message: "Usuário não encontrado em nenhuma comissão" });
                }

                // Remover usuario "id_cim" da comissão
                const comissaoRemoveUser = await comissaoUser.delete();

                if (!comissaoRemoveUser) {
                    return response.status(422).send({ response: "error", message: "Não foi possível remover usuário da comissão" });
                }

                return response.status(200).send({ response: "sucess", message: "Usuário removido da comissão", details: comissaoRemoveUser });
            }

            return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Nomear usuário Presidente da comissão */
    async setUserPresidente({ params, auth, response }) {

    }
}

module.exports = ComissaoController