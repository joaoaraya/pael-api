'use strict';

const Hash = use('Hash');
const Database = use('Database');
// Dados e funções para esta tabela
const User = use('App/Models/User');
const UserData = use('App/Models/UserData');
const UserHistory = use('App/Models/UserHistory');

class UserDataCargoController {

    /* Listar todos cargos atribuidos aos usuarios */
    async index({ response }) {
        try {
            // Liste todos os cargos ocupados por usuarios
            const userCargos = await UserData.query()
                .select("id_cim", "nm_cargo")
                .whereNotNull("nm_cargo") // Não nulos
                .where("nm_cargo", "<>", "") // Diferente de ""
                .orderBy("nm_cargo", "asc")
                .fetch();

            if (userCargos) {
                return userCargos.rows.map(user => ({
                    cim: user.id_cim,
                    cargo: user.nm_cargo
                }));
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }

    /* Atribuir novo cargo ao usuario */
    async store({ params, request, response, auth }) {
        try {
            // Mostrar dados do usuario com o 'nm_cargo' = Presidente
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }

            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;

            if (isUserPresidente) {
                // Obter o cargo do id_cim do usuario solicitado
                const user = await UserData.query().select("nm_cargo", "ic_ativo").where("id_cim", params.id_cim).first();

                if (!user) {
                    return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
                }
                if (!user.ic_ativo) {
                    return response.status(403).send({ response: "error", message: "Usuário inativo" });
                }
                if (user.nm_cargo !== "" && user.nm_cargo !== null) {
                    return response.status(409).send({ response: "error", message: "Usuário já possui cargo", details: user.nm_cargo });
                }

                // Verificar se o cargo solicidato já está atribuido a um usuário
                const dataCargo = request.only(["nm_cargo"]);
                const cargoExists = await UserData.query().select("nm_cargo").where("nm_cargo", dataCargo.nm_cargo).first();

                if (cargoExists) {
                    return response.status(409).send({ response: "error", message: "Cargo indisponível" });
                }

                // Atribuir cargo ao id_cim do usuario + salvar o histórico
                const userCargo = await UserData.query().where("id_cim", params.id_cim).update(dataCargo);

                const dataHistory = {
                    id_cim: params.id_cim,
                    ic_cargo_atual: 1,
                    ...request.only(["nm_cargo", "dt_cargo_nomeacao", "dt_cargo_termino"])
                }
                const userHistory = await UserHistory.create(dataHistory);

                if (!userCargo && !userHistory) {
                    return response.status(422).send({ response: "error", message: "Não foi possivel atribuir o cargo ao usuário" });
                }

                return response.status(200).send({ response: "sucess", message: "Novo cargo atribuído", details: [userCargo, UserHistory] });
            }

            return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }

    /* Mostrar cargo e histórico de um usuario */
    async show({ params, auth, response }) {

    }

    /* Atribuir o cargo de Presidente para outro usuario */
    async changePresidente({ params, response, auth }) {
        try {
            // Mostrar dados do usuario com o 'nm_cargo' = Presidente
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }

            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;

            if (isUserPresidente) {
                // Obter dados do id_cim do usuario solicitado (futuro novo Presidente)
                const newUser = await UserData.query().select("nm_cargo", "ic_ativo").where("id_cim", params.id_cim).first();

                if (!newUser) {
                    return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
                }
                if (!newUser.ic_ativo) {
                    return response.status(403).send({ response: "error", message: "Usuário inativo" });
                }
                if (newUser.nm_cargo !== "" && newUser.nm_cargo !== null) {
                    return response.status(409).send({ response: "error", message: "Usuário já possui cargo", details: newUser.nm_cargo });
                }

                // Finalizar o cargo do Presidente
                const userCargo = await UserData.query().where("id_cim", userPresidente.id_cim).update({
                    nm_cargo: null
                });
                const userHistory = await UserHistory.query().where("id_cim", userPresidente.id_cim).where("ic_cargo_atual", 1).update({
                    ic_cargo_atual: 0,
                    dt_cargo_termino: Database.raw('NOW()') // Data atual
                });

                if (!userCargo && !userHistory) {
                    return response.status(422).send({ response: "error", message: "Não foi possível finalizar o mandato do Presidente" });
                }

                // Atribuir cargo de Presidente ao id_cim do usuario + salvar o histórico
                const newUserCargo = await UserData.query().where("id_cim", params.id_cim).update({
                    nm_cargo: "PRESIDENTE"
                });
                const newUserHistory = await UserHistory.create({
                    id_cim: params.id_cim,
                    ic_cargo_atual: 1,
                    nm_cargo: "PRESIDENTE",
                    dt_cargo_nomeacao: Database.raw('NOW()'), // Data atual
                    dt_cargo_termino: Database.raw('DATE_ADD(NOW(), INTERVAL 4 YEAR)') // Data atual + 4 anos
                });

                if (!newUserCargo && !newUserHistory) {
                    return response.status(422).send({ response: "error", message: "Não foi possível atribuir o cargo ao usuário" });
                }

                return response.status(200).send({ response: "sucess", message: "Novo Presidente nomeado com sucesso", });
            }

            return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }

    /* Finalizar um cargo*/
    async end({ params, response, auth }) {
        try {
            // Mostrar dados do usuario com o 'nm_cargo' = Presidente
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }

            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;

            if (isUserPresidente) {
                // Obter o cargo do id_cim do usuario solicitado
                const user = await UserData.query().select("nm_cargo").where("id_cim", params.id_cim).first();

                if (!user) {
                    return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
                }
                if (user.nm_cargo === "" || user.nm_cargo === null) {
                    return response.status(400).send({ response: "error", message: "Usuário sem cargo atribuído" });
                }
                if (user.nm_cargo === "PRESIDENTE") {
                    return response.status(403).send({ response: "error", message: "Para finalizar seu mandato como Presidente, transfira-o para outro usuário" });
                }

                const userCargo = await UserData.query().where("id_cim", params.id_cim).update({
                    nm_cargo: null
                });
                const userHistory = await UserHistory.query().where("id_cim", params.id_cim).where("ic_cargo_atual", 1).update({
                    ic_cargo_atual: 0,
                    dt_cargo_termino: Database.raw('NOW()') // Data atual
                });

                if (!userCargo && !userHistory) {
                    return response.status(422).send({ response: "error", message: "Não foi possível remover o cargo do usuário" });
                }

                return response.status(200).send({ response: "sucess", message: "Cargo finalizado com sucesso", details: [userCargo, UserHistory] });
            }

            return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }
}

module.exports = UserDataCargoController