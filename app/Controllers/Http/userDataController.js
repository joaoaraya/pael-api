'use strict';

const Hash = use('Hash');
const User = use('App/Models/User'); // Dados e funções para esta tabela
const UserData = use('App/Models/UserData'); // Dados e funções para esta tabela

class UserController {

    /* Mostrar dados de todos os usuarios */
    async index({ response, auth }) {
        try {
            const userPresidente = await UserData.query().where("nm_cargo", "PRESIDENTE").first();

            const selectedColumns = ["ds_foto_url", "nm_pessoa", "id_cim", "nm_loja", "id_loja", "nm_cargo", "ic_ativo", "ds_situacao"];
            const userSelectedData = await UserData.query().select(selectedColumns).fetch();
            const userData = await UserData.query().fetch();

            if (userPresidente) {
                if (userData && userSelectedData) {
                    // Verifica se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
                    if (auth.user.id_cim === userPresidente.id_cim) {
                        // Mostrar todos os dados para o usuario Presidente
                        return userData;
                    }
                    else {
                        // Mostrar dados selecionados para os demais usuarios
                        return userSelectedData;
                    }
                }
                return response.status(401).send({ response: "error", message: "Autenticação negada" });
            }
            // Se não encontrar um usuario Presidente (raro)
            else {
                if (userSelectedData) {
                    return userSelectedData;
                }
                return response.status(401).send({ response: "error", message: "Autenticação negada" });
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", error: error });
        }
    }

    /* Criar dados */
    async store({ request, response }) {
        try {
            const data = request.only(["id_cim", "nm_pessoa", "ic_ativo", "ds_situacao", "id_loja", "nm_loja", "nr_cpf", "ds_email", "nr_celular", "nm_cargo", "dt_cargo_nomeacao", "id_cim_suplente", "nm_suplente", "ds_foto_url"]);

            const userData = await UserData.create(data);

            if (userData) {
                return userData;
            }

            return response.status(200).send({ response: "error", message: "Não foi possivel cadastrar dados" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", error: error });
        }
    }

    /* Mostrar linha específica */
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
            return response.status(500).send({ response: "error", message: "Erro no servidor", error: error });
        }
    }

    /* Atualizar dados específicos */
    async update({ params, request, response, auth }) {
        try {
            const tb_column = "id_cim"; // Qual coluna pesquisar
            const columnsData = request.only(["nm_pessoa", "nr_cpf", "ds_email", "nr_celular"]); // Quais colunas mosrtar
            const { ds_password } = request.only(["ds_password"]);

            const user = await User.query().where(tb_column, params.id_cim).first();
            const userData = await UserData.query().where(tb_column, params.id_cim).first();

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
            }

            // Verifica se o usuário autenticado é o mesmo que está tentando atualizar o perfil
            if (auth.user.id_cim === user.id_cim) {

                // Atualize os dados do usuário
                if (ds_password) {
                    // Se uma nova senha for fornecida, faça o hash da senha
                    const hashedPassword = await Hash.make(ds_password);
                    await User.query().where(tb_column, params.id_cim).update({ ds_password: hashedPassword });
                }

                if (userData) {
                    await UserData.query().where(tb_column, params.id_cim).update(columnsData);
                }

                return response.status(200).send({ response: "sucess", message: "Dados atualizados" });
            }
            else {
                return response.status(403).send({ response: "error", message: "Permição negada" });
            }
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", error: error });
        }
    }

    /* Deletar dados */
    async destroy({ params, request, response }) {

    }
}

module.exports = UserController