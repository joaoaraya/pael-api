'use strict';

const User = use('App/Models/User');
const Hash = use('Hash');
const { checkIsUserPresidente, checkIsUserSecretarioVice } = require('../../Functions/RestricaoDeAcessos');

class AuthController {
    async login({ auth, request, response }) {
        try {
            const { id_cim, ds_password } = request.all();

            const user = await User.findBy("id_cim", id_cim);

            if (!user) {
                return response.status(404).send({ response: "error", message: "CIM inválido!" });
            }

            // Verificar se a senha fornecida corresponde à senha criptografada no banco de dados
            const isVerified = await Hash.verify(ds_password, user.ds_password);

            if (!isVerified) {
                return response.status(401).send({ response: "error", message: "Senha incorreta!" });
            }

            const token = await auth.attempt(id_cim, ds_password);
            return token;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    async register({ auth, request, response }) {
        // O usuário logado é o Presidente, vice ou secretário?
        const isUserPresidente = await checkIsUserPresidente(auth, response);
        const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);

        if (!isUserPresidente && !isUserSecretarioVice) {
            return response.status(403).send({ response: "error", message: "Permição negada!" });
        }

        const { id_cim, ds_password } = request.all();

        try {
            // Criptografe a senha antes de armazená-la no banco de dados
            const hashedPassword = await Hash.make(ds_password);

            const user = new User();
            user.id_cim = id_cim;
            user.ds_password = hashedPassword;
            await user.save();

            return response.status(201).send({ response: "success", message: "Usuário registrado!" });
        }
        catch (error) {
            console.error(error);
            response.status(400).send({ response: "error", message: "Erro ao registrar usuário!", datails: error });
        }
    }

    async registerMany({ request, response }) {
        // Obtenha a matriz de usuários do JSON
        const { users } = request.only(['users']);

        try {
            for (const userData of users) {
                const { id_cim, ds_password } = userData;

                // Criptografe a senha antes de armazená-la no banco de dados
                const hashedPassword = await Hash.make(ds_password);

                const user = new User();
                user.id_cim = id_cim;
                user.ds_password = hashedPassword;
                await user.save();
            }

            return response.status(201).send({ response: "success", message: "Usuários registrados!" });
        } catch (error) {
            console.error(error);
            response.status(400).send({ response: "error", message: "Erro ao registrar usuários!", datails: error });
        }
    }
}

module.exports = AuthController;
