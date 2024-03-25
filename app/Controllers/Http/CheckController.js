'use strict';

const {
    checkIsUserPresidente,
    checkIsUserSecretarioVice,
    checkIsUserPresidenteComissao,
    checkIsSameUser
} = require('../../Functions/RestricaoDeAcessos');
const Hash = use('Hash');
const User = use('App/Models/User');

class CheckController {

    /* Usuário é presidente? */
    async presidente({ auth, response }) {
        try {
            const isUserPresidente = await checkIsUserPresidente(auth, response);
            return isUserPresidente ? true : false;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Usuário é secretario ou vice-presidente? */
    async secretarioVice({ auth, response }) {
        try {
            const isUserSecretarioVice = await checkIsUserSecretarioVice(auth);
            return isUserSecretarioVice ? true : false;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Usuário é presidente da comissão? */
    async presidenteComissao({ auth, params, response }) {
        try {
            const isUserPresidenteComissao = await checkIsUserPresidenteComissao(params.id_comissao, auth);
            return isUserPresidenteComissao ? true : false;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Usuário é o autor? (o id_cim fornecido é igual ao autenticado?) */
    async autor({ auth, params, response }) {
        try {
            const isUserAutor = await checkIsSameUser(params.id_cim, auth, response);
            return isUserAutor ? true : false;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }

    /* Senha do usuário está certa? */
    async password({ auth, request, response }) {
        try {
            const data = { password: request.input("password") }

            const user = await User.findBy("id_cim", auth.user.id_cim);

            // Verificar se a senha fornecida corresponde à senha criptografada no banco de dados
            const senhaEstaCorreta = await Hash.verify(data.password, user.ds_password);
            return senhaEstaCorreta ? true : false;
        }
        catch (error) {
            console.error(error);
            return response.status(500).send({ response: "error", message: "Erro no servidor!", datails: error });
        }
    }
}

module.exports = CheckController;