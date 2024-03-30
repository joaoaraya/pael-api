'use strict';

const { checkIsSameUser, checkIsUserPresidente, checkIsUserSecretarioVice } = require('../../Functions/RestricaoDeAcessos');
const { formatDateToISO } = require('../../Functions/Formatacao');

// Sistema de criptografia
const Hash = use('Hash');

// Dados e funções para estas tabelas
const User = use('App/Models/User');
const UserData = use('App/Models/UserData');
const UserHistory = use('App/Models/UserHistory');


class UserDataController {

    /* Mostrar dados de todos os usuários */
    async index({ auth, response }) {
        try {
            const defaultColumns = ["nm_pessoa", "id_cim", "nm_loja", "id_loja", "nm_cargo", "ic_ativo", "ds_situacao", "dt_situacao"];
            const selectedColumns = {
                default: defaultColumns,
                all: [...defaultColumns, "dt_nascimento", "nr_cpf", "ds_email", "nr_celular", "id_cim_suplente", "nm_suplente"]
            };

            // O usuário logado é o Presidente, vice ou secretário?
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            // Quantas colunas mostrar? Mais para o Presidente / Menos para o usuário comum
            let columns = (isUserPresidente || isUserSecretarioVice) ? selectedColumns.all : selectedColumns.default;
            let userData = await UserData.query().select(columns).orderBy('nm_pessoa', 'asc').fetch();

            if (!userData) {
                return response.status(404).send({ response: "error", message: "Dados de usuários não encontrados!" });
            }

            // Se eu for o usuário com o cargo de Presidente, vice ou secretário
            if (isUserPresidente || isUserSecretarioVice) {

                // Adicionar histórico de cargos para cada usuário listado
                userData = await Promise.all(userData.rows
                    .filter(user => !["000000"].includes(user.id_cim)) // Ignorar o usuario Suporte
                    .map(async (user) => {

                        const userHistories = await UserHistory.query()
                            .select("nm_cargo", "dt_cargo_nomeacao", "dt_cargo_termino")
                            .where("id_cim", user.id_cim)
                            .orderBy("dt_cargo_termino", "desc")
                            .fetch();

                        if (userHistories) {
                            const cargos = userHistories.toJSON().map(cargo => ({
                                nome: cargo.nm_cargo,
                                dataNomeacao: formatDateToISO(cargo.dt_cargo_nomeacao),
                                dataTermino: formatDateToISO(cargo.dt_cargo_termino)
                            }));

                            return {
                                nome: user.nm_pessoa,
                                cim: user.id_cim,
                                loja: user.nm_loja,
                                lojaNumero: user.id_loja,
                                cargo: user.nm_cargo,
                                ativo: user.ic_ativo === 1,
                                situacao: user.ds_situacao,
                                situacaoData: formatDateToISO(user.dt_situacao),
                                dataNascimento: formatDateToISO(user.dt_nascimento),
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
            // Se eu for o usuário comum
            else {
                userData = userData.rows
                    .filter(user => !["000000"].includes(user.id_cim)) // Ignorar o usuario Suporte
                    .map(user => ({
                        nome: user.nm_pessoa,
                        cim: user.id_cim,
                        loja: user.nm_loja,
                        lojaNumero: user.id_loja,
                        cargo: user.nm_cargo,
                        ativo: user.ic_ativo === 1,
                        situacao: user.ds_situacao,
                        situacaoData: formatDateToISO(user.dt_situacao)
                    }));
            }

            return userData;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Mostrar dados de um usuário */
    async show({ auth, params, response }) {
        try {
            let idCim = params.id_cim;

            // Se o parametro for "me" mostrar dados do usuario autenticado
            if (params.id_cim === "me") {
                idCim = auth.user.id_cim;
            }
            // Se o parametro for "presidente" mostrar dados do usuário com cargo de presidente
            else if (params.id_cim === "presidente") {
                const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();
                idCim = userPresidente.id_cim;
            }

            // O usuário logado é o dono do perfil ou Presidente?
            const isUser = await checkIsSameUser(idCim, auth, response);
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            const selectedColumns = ["nm_pessoa", "id_cim", "nm_loja", "id_loja", "nm_cargo", "ic_ativo", "ds_situacao", "dt_situacao", "dt_nascimento", "nr_cpf", "ds_email", "nr_celular", "id_cim_suplente", "nm_suplente"];
            let userData = await UserData.query().select(selectedColumns).where("id_cim", idCim).first();

            if (!userData) {
                return response.status(404).send({ response: "error", message: "Dados do usuário não encontrados!" });
            }

            const user = {
                nome: userData.nm_pessoa,
                cim: userData.id_cim,
                loja: userData.nm_loja,
                lojaNumero: userData.id_loja,
                cargo: userData.nm_cargo,
                ativo: userData.ic_ativo === 1,
                situacao: userData.ds_situacao,
                situacaoData: formatDateToISO(userData.dt_situacao)
            }

            // Mostrar mais dados para o dono do perfil ou Presidente, vice ou secretário?
            if (isUser || isUserPresidente || isUserSecretarioVice) {
                // Adicionar o histórico de cargos para o usuário
                const userHistories = await UserHistory.query()
                    .select("nm_cargo", "dt_cargo_nomeacao", "dt_cargo_termino")
                    .where("id_cim", idCim)
                    .orderBy("dt_cargo_termino", "desc")
                    .fetch();

                let cargos = [];

                if (userHistories) {
                    cargos = userHistories.toJSON().map(cargo => ({
                        nome: cargo.nm_cargo,
                        dataNomeacao: formatDateToISO(cargo.dt_cargo_nomeacao),
                        dataTermino: formatDateToISO(cargo.dt_cargo_termino)
                    }));
                }

                user.dataNascimento = formatDateToISO(userData.dt_nascimento);
                user.cpf = userData.nr_cpf;
                user.email = userData.ds_email;
                user.celular = userData.nr_celular;
                user.cimSuplente = userData.id_cim_suplente;
                user.nomeSuplente = userData.nm_suplente;
                user.cargos = cargos;
            }

            return response.status(200).send(user);
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error });
        }
    }

    /* Criar dados de um usuário */
    async store({ auth, request, response }) {
        try {
            // Verificar se o usuário logado é o Presidente, vice ou secretário
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            if (!isUserPresidente && !isUserSecretarioVice) {
                return response.status(403).send({ response: "error", message: "Permissão negada!" });
            }

            // Extrair os dados da requisição
            const data = request.only(["id_cim", "nm_pessoa", "ic_ativo", "ds_situacao", "id_loja", "nm_loja", "dt_nascimento", "nr_cpf", "ds_email", "nr_celular", "id_cim_suplente", "nm_suplente"]);

            // Criar um novo registro de UserData
            const userData = await UserData.create({
                ...data,
                dt_situacao: new Date() // Data atual
            });

            if (!userData) {
                return response.status(422).send({ response: "error", message: "Não foi possível cadastrar dados!" });
            }

            return response.status(200).send({ response: "success", message: "Novo deputado cadastrado!", details: userData });
        } catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", details: error.message });
        }
    }

    /* Atualizar dados de um usuário */
    async update({ auth, params, request, response }) {
        try {
            const idCim = params.id_cim;

            // O usuário logado é o dono do perfil ou Presidente?
            const isUser = await checkIsSameUser(idCim, auth, response);
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            if (!isUser && !isUserPresidente && !isUserSecretarioVice) {
                return response.status(403).send({ response: "error", message: "Permição negada!" });
            }

            const tb_column = "id_cim"; // Qual coluna pesquisar
            const columnsData = request.only([
                "nm_pessoa",
                "dt_nascimento",
                "nr_cpf",
                "ds_email",
                "nr_celular",
                ...((isUserPresidente || isUserSecretarioVice) ? [
                    "id_loja",
                    "nm_loja",
                    "id_cim_suplente",
                    "nm_suplente",
                    "ic_ativo",
                    "ds_situacao",
                    "dt_situacao"
                ] : [])
            ]); // Quais colunas mostrar

            const userData = await UserData.query().where(tb_column, params.id_cim).first();

            if (userData) {
                await UserData.query().where(tb_column, params.id_cim).update(columnsData);
            }

            return response.status(200).send({ response: "success", message: "Dados atualizados!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Atualizar senha do usuário */
    async updatePassword({ auth, params, request, response }) {
        try {
            const idCim = params.id_cim;

            // O usuário logado é o dono do perfil ou Presidente?
            const isUser = await checkIsSameUser(idCim, auth, response);
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

            if (!isUser && !isUserPresidente && !isUserSecretarioVice) {
                return response.status(403).send({ response: "error", message: "Permição negada!" });
            }

            const { ds_password } = request.only(["ds_password"]);

            if (ds_password) {
                // Se uma nova senha for fornecida, faça o hash da senha
                const hashedPassword = await Hash.make(ds_password);
                await User.query().where("id_cim", params.id_cim).update({ ds_password: hashedPassword });
            }

            return response.status(200).send({ response: "success", message: "Senha atualizada!" });
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }
}

module.exports = UserDataController;