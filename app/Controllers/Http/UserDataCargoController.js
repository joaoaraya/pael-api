'use strict';

const { checkIsUserPresidente } = require('../../Functions/RestricaoDeAcessos');
// Funções especificas do SQL
const Database = use('Database');
// Dados e funções para estas tabelas
const UserData = use('App/Models/UserData');
const UserHistory = use('App/Models/UserHistory');


const todosCargos = [
    "PRESIDENTE",
    "1º VICE-PRESIDENTE",
    "2º VICE-PRESIDENTE",
    "1º SECRETÁRIO",
    "2º SECRETÁRIO",
    "PROCURADOR LEGISLATIVO",
    "PROCURADOR LEGISLATIVO SUPLENTE",
    "DIRETOR DE HOSPITALÁRIA",
    "DIRETOR DE HOSPITALÁRIA SUPLENTE",
    "DIRETOR DE CERIMONIAL",
    "DIRETOR DE CERIMONIAL SUPLENTE",
    "DIRETOR DE HARMONIA",
    "DIRETOR DE HARMONIA SUPLENTE",
    "DIRETOR DE GUARDA LEGISLATIVA",
    "DIRETOR DE GUARDA LEGISLATIVA SUPLENTE"
];


class UserDataCargoController {

    /* Listar todos cargos atribuídos aos usuarios */
    async indexUsers({ response }) {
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
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Listar todos cargos */
    async index({ response }) {
        try {
            return todosCargos;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Atribuír novo cargo ao usuário */
    async store({ auth, params, request, response }) {
        try {
            // O usuário logado é o Presidente?
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            if (!isUserPresidente) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente!" });
            }

            // Obter o cargo do id_cim do usuario solicitado
            const user = await UserData.query().select("nm_cargo", "ic_ativo").where("id_cim", params.id_cim).first();

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
            }
            if (!user.ic_ativo) {
                return response.status(403).send({ response: "error", message: "Deputado inativo!" });
            }
            if (user.nm_cargo !== "" && user.nm_cargo !== null) {
                return response.status(409).send({ response: "error", message: "Deputado já possui cargo!", details: user.nm_cargo });
            }

            // Verificar se o cargo solicidato já está atribuido a um usuário
            const dataCargo = request.only(["nm_cargo"]);
            const cargoExists = await UserData.query().select("nm_cargo").where("nm_cargo", dataCargo.nm_cargo).first();

            if (cargoExists) {
                return response.status(409).send({ response: "error", message: "Cargo indisponível!" });
            }

            // Verificar se o cargo é válido
            if (!todosCargos.includes(dataCargo.nm_cargo)) {
                return response.status(400).send({ response: "error", message: "Cargo inválido!" });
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
                return response.status(422).send({ response: "error", message: "Não foi possível atribuir o cargo ao usuário!" });
            }

            return response.status(200).send({ response: "success", message: "Novo cargo atribuído!", details: [userCargo, UserHistory] });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Atribuir o cargo de Presidente para outro usuário */
    async changePresidente({ auth, params, request, response }) {
        try {
            // O usuário logado é o Presidente?
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            if (!isUserPresidente) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente!" });
            }

            // Obter dados do id_cim do usuario solicitado (futuro novo Presidente)
            const newUser = await UserData.query().select("nm_cargo", "ic_ativo").where("id_cim", params.id_cim).first();

            if (!newUser) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
            }
            if (!newUser.ic_ativo) {
                return response.status(403).send({ response: "error", message: "Deputado inativo!" });
            }
            if (newUser.nm_cargo !== "" && newUser.nm_cargo !== null) {
                return response.status(409).send({ response: "error", message: "Deputado já possui um cargo!", details: newUser.nm_cargo });
            }

            // Finalizar o cargo do Presidente

            // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            const userCargo = await UserData.query().where("id_cim", userPresidente.id_cim).update({
                nm_cargo: null
            });
            const userHistory = await UserHistory.query().where("id_cim", userPresidente.id_cim).where("ic_cargo_atual", 1).update({
                ic_cargo_atual: 0,
                dt_cargo_termino: Database.raw('NOW()') // Data atual
            });

            if (!userCargo && !userHistory) {
                return response.status(422).send({ response: "error", message: "Não foi possível finalizar o mandato do Presidente!" });
            }

            // Atribuir cargo de Presidente ao id_cim do usuario + salvar o histórico
            const newUserCargo = await UserData.query().where("id_cim", params.id_cim).update({
                nm_cargo: "PRESIDENTE"
            });
            const newUserHistory = await UserHistory.create({
                id_cim: params.id_cim,
                ic_cargo_atual: 1,
                nm_cargo: "PRESIDENTE",
                ...request.only(["dt_cargo_nomeacao", "dt_cargo_termino"])
            });

            if (!newUserCargo && !newUserHistory) {
                return response.status(422).send({ response: "error", message: "Não foi possível atribuir o cargo ao usuário!" });
            }

            return response.status(200).send({ response: "success", message: "Novo Presidente nomeado!", });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Finalizar um cargo*/
    async end({ auth, params, response }) {
        try {
            // O usuário logado é o Presidente?
            const isUserPresidente = await checkIsUserPresidente(auth, response);

            if (!isUserPresidente) {
                return response.status(403).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente!" });
            }

            // Obter o cargo do id_cim do usuario solicitado
            const user = await UserData.query().select("nm_cargo").where("id_cim", params.id_cim).first();

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
            }
            if (user.nm_cargo === "" || user.nm_cargo === null) {
                return response.status(400).send({ response: "error", message: "Usuário sem cargo atribuído!" });
            }
            if (user.nm_cargo === "PRESIDENTE") {
                return response.status(403).send({ response: "error", message: "Para finalizar seu mandato como Presidente, transfira-o para outro Deputado!" });
            }

            const userCargo = await UserData.query().where("id_cim", params.id_cim).update({
                nm_cargo: null
            });
            const userHistory = await UserHistory.query().where("id_cim", params.id_cim).where("ic_cargo_atual", 1).update({
                ic_cargo_atual: 0,
                dt_cargo_termino: Database.raw('NOW()') // Data atual
            });

            if (!userCargo && !userHistory) {
                return response.status(422).send({ response: "error", message: "Não foi possível remover o cargo do usuário!" });
            }

            return response.status(200).send({ response: "success", message: "Mandato finalizado!", details: [userCargo, UserHistory] });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }
}

module.exports = UserDataCargoController;