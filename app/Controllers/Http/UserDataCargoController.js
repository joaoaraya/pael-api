'use strict';

const Hash = use('Hash');
// Dados e funções para esta tabela
const User = use('App/Models/User');
const UserData = use('App/Models/UserData');
const UserHistory = use('App/Models/UserHistory');

class UserDataCargoController {

    /* Mostrar todos cargos atribuidos aos usuarios */
    async index({ response, auth }) {
    }

    /* Criar novo cargo */
    async store({ params, request, response, auth }) {
        try {
            // Me mostre dados do usuario com o 'nm_cargo' = Presidente
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }

            // Verifica se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;

            if (isUserPresidente) {
                // Obter o cargo do id_cim do usuario solicitado
                const user = await UserData.query().select("nm_cargo", "ic_ativo").where("id_cim", params.id_cim).first();

                if (!user) {
                    return response.status(200).send({ response: "error", message: "Usuário não encontrado" });
                }
                if (!user.ic_ativo) {
                    return response.status(200).send({ response: "error", message: "Usuário inativo" });
                }
                if (user.nm_cargo !== "" && user.nm_cargo !== null) {
                    return response.status(200).send({ response: "error", message: "Usuário já possui cargo", details: user.nm_cargo });
                }

                // Verificar se o cargo solicidato já está atribuido a um usuário
                const dataCargo = request.only(["nm_cargo"]);
                const cargoExists = await UserData.query().select("nm_cargo").where("nm_cargo", dataCargo.nm_cargo).first();

                if (cargoExists) {
                    return response.status(200).send({ response: "error", message: "Cargo indisponível" });
                }

                // Atribuir cargo ao id_cim do usuario + salvar histórico
                const userCargo = await UserData.query().where("id_cim", params.id_cim).update(dataCargo);

                const dataHistory = {
                    id_cim: params.id_cim,
                    ...request.only(["nm_cargo", "dt_cargo_nomeacao", "dt_cargo_termino"])
                }
                const userHistory = await UserHistory.create(dataHistory);

                if (!userCargo && !userHistory) {
                    return response.status(200).send({ response: "error", message: "Não foi possivel atribuir o cargo ao usuário" });
                }

                return response.status(200).send({ response: "sucess", message: "Novo cargo atribuído", details: [userCargo, UserHistory] });
            }

            return response.status(200).send({ response: "error", message: "Permição negada! Ação exclusiva do Presidente" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }

    /* Mostrar cargo de um usuario específica */
    async show({ params, auth, response }) {
        try {
            const tb_column = "id_cim"; // Qual coluna pesquisar
            const selectedColumns = ["nm_pessoa", "nr_cpf", "ds_email", "nr_celular", "ds_foto_url"]; // Quais colunas mosrtar

            const user = await User.query().where(tb_column, params.id_cim).first(); // Pesquisar id_cim na tabela de logins
            const userData = await UserData.query().where(tb_column, params.id_cim).select(selectedColumns).first(); // pesquisar o mesmo id_cim na tabela de dados dos usuários

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
            }

            // Verifica se o usuário autenticado é o mesmo que está tentando visualizar o perfil
            if (auth.user.id_cim === user.id_cim) {
                // Mostrar colunas selecinadas no resultado
                return userData;
            }
            else {
                return response.status(403).send({ response: "error", message: "Permição negada" });
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", details: error });
        }
    }

    /* Atualizar dados */
    async update({ params, request, response, auth }) {
    }

    /* Deletar dados */
    async destroy({ params, request, response }) {

    }
}

module.exports = UserDataCargoController