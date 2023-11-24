'use strict';

// Sistema de criptografia
const Hash = use('Hash');
// Dados e funções para estas tabelas
const User = use('App/Models/User');
const UserData = use('App/Models/UserData');
const UserHistory = use('App/Models/UserHistory');

class UserDataController {

    /* Mostrar dados de todos os usuarios */
    async index({ response, auth }) {
        try {
            const defaultColumns = ["ds_foto_url", "nm_pessoa", "id_cim", "nm_loja", "id_loja", "nm_cargo", "ic_ativo", "ds_situacao"];
            const selectedColumns = {
                default: defaultColumns,
                all: [...defaultColumns, "nr_cpf", "ds_email", "nr_celular", "id_cim_suplente", "nm_suplente"]
            };

            // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }

            // Verifica se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;

            // Quantas colunas mostrar? Mais para o Presidente / Menos para o usuario comum
            let columns = isUserPresidente ? selectedColumns.all : selectedColumns.default;
            let userData = await UserData.query().select(columns).orderBy('nm_pessoa', 'asc').fetch();

            if (!userData) {
                return response.status(404).send({ response: "error", message: "Dados de usuários não encontrados" });
            }

            // Se eu for o usuario com o cargo de Presidente
            if (isUserPresidente) {
                // Adicionar histórico de cargos para cada usuario listado
                userData = await Promise.all(userData.rows.map(async (user) => {
                    const userHistories = await UserHistory.query()
                        .select("nm_cargo", "dt_cargo_nomeacao", "dt_cargo_termino")
                        .where("id_cim", user.id_cim)
                        .orderBy("dt_cargo_termino", "desc")
                        .fetch();

                    if (userHistories) {
                        const cargos = userHistories.toJSON().map(cargo => ({
                            nome: cargo.nm_cargo,
                            dataNomeacao: cargo.dt_cargo_nomeacao,
                            dataTermino: cargo.dt_cargo_termino
                        }));

                        return {
                            fotoURL: user.ds_foto_url,
                            nome: user.nm_pessoa,
                            cim: user.id_cim,
                            loja: user.nm_loja,
                            lojaNumero: user.id_loja,
                            cargo: user.nm_cargo,
                            ativo: user.ic_ativo,
                            situacao: user.ds_situacao,
                            cpf: user.nr_cpf,
                            email: user.ds_email,
                            celular: user.nr_celular,
                            cimSuplente: user.id_cim_suplente,
                            nomeSuplente: user.nm_suplente,
                            cargos: cargos
                        }
                    }
                }));
            }
            // Se eu for o usuario comum
            else {
                userData = userData.rows.map(user => ({
                    fotoURL: user.ds_foto_url,
                    nome: user.nm_pessoa,
                    cim: user.id_cim,
                    loja: user.nm_loja,
                    lojaNumero: user.id_loja,
                    cargo: user.nm_cargo,
                    ativo: user.ic_ativo,
                    situacao: user.ds_situacao
                }));
            }

            return userData;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Criar dados de um usuario */
    async store({ request, response }) {
        try {
            const data = request.only(["id_cim", "nm_pessoa", "ic_ativo", "ds_situacao", "id_loja", "nm_loja", "nr_cpf", "ds_email", "nr_celular", "id_cim_suplente", "nm_suplente", "ds_foto_url"]);

            const userData = await UserData.create(data);

            if (!userData) {
                return response.status(422).send({ response: "error", message: "Não foi possivel cadastrar dados" });
            }

            return response.status(200).send({ response: "sucess", message: "Dados cadastrados com sucesso", details: userData });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Mostrar dados de um usuario */
    async show({ params, auth, response }) {
        try {
            //--- Processo para saber se o usuario é o mesmo que o autenticado ---//

            // Pesquisar "id_cim" na tabela de usuarios
            const user = await User.query().where("id_cim", params.id_cim).first();

            if (!user) {
                return response.status(404).send({ response: "error", message: "Usuário não encontrado" });
            }
            // Verificar se o "id_cim" do usuário autenticado é o mesmo quem está tentando visualizar o perfil
            const isUser = auth.user.id_cim === user.id_cim;

            //--- Processo para saber se o usuario autenticado é presidente ---//

            // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
            const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

            if (!userPresidente) {
                return response.status(404).send({ response: "error", message: "Presidente ausente no sistema" });
            }
            // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente
            const isUserPresidente = auth.user.id_cim === userPresidente.id_cim;

            if (isUser || isUserPresidente) {
                // Quais colunas mostrar
                const selectedColumns = ["ds_foto_url", "nm_pessoa", "id_cim", "nm_loja", "id_loja", "nm_cargo", "ic_ativo", "ds_situacao", "nr_cpf", "ds_email", "nr_celular", "id_cim_suplente", "nm_suplente"];
                let userData = await UserData.query().select(selectedColumns).where("id_cim", params.id_cim).first();

                if (!userData) {
                    return response.status(404).send({ response: "error", message: "Dados do usuário não encontrados" });
                }

                // Adicionar o histórico de cargos para o usuario
                const userHistories = await UserHistory.query()
                    .select("nm_cargo", "dt_cargo_nomeacao", "dt_cargo_termino")
                    .where("id_cim", params.id_cim)
                    .orderBy("dt_cargo_termino", "desc")
                    .fetch();

                let cargos = [];

                if (userHistories) {
                    cargos = userHistories.toJSON().map(cargo => ({
                        nome: cargo.nm_cargo,
                        dataNomeacao: cargo.dt_cargo_nomeacao,
                        dataTermino: cargo.dt_cargo_termino
                    }));
                }

                return {
                    fotoURL: userData.ds_foto_url,
                    nome: userData.nm_pessoa,
                    cim: userData.id_cim,
                    loja: userData.nm_loja,
                    lojaNumero: userData.id_loja,
                    cargo: userData.nm_cargo,
                    ativo: userData.ic_ativo,
                    situacao: userData.ds_situacao,
                    cpf: userData.nr_cpf,
                    email: userData.ds_email,
                    celular: userData.nr_celular,
                    cimSuplente: userData.id_cim_suplente,
                    nomeSuplente: userData.nm_suplente,
                    cargos: cargos
                }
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

    /* Atualizar dados de um usuario (OLD + FAZER) */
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
            return response.status(500).send({ response: "error", message: "Erro no servidor", datails: error });
        }
    }

    /* Desativar usuario (FAZER) */
    async disable({ params, request, response }) {
    }
}

module.exports = UserDataController