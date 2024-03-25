'use strict';

const User = use('App/Models/User');
const UserData = use('App/Models/UserData');
const ComissaoUsers = use('App/Models/ComissaoUsers');

// Verificar se o usuário é o mesmo que o autenticado
async function checkIsSameUser(idCim, auth, response) {
    const user = await User.query().where("id_cim", idCim).first();

    if (!user) {
        return response.status(404).send({ response: "error", message: "Usuário não encontrado!" });
    }

    return auth.user.id_cim === user.id_cim;
}

// Verificar se o usuário autenticado é Presidente ou Suporte (Adm superior)
async function checkIsUserPresidente(auth, response) {
    // Mostrar o "id_cim" do usuario com o "nm_cargo" = PRESIDENTE
    const userPresidente = await UserData.query().select("id_cim").where("nm_cargo", "PRESIDENTE").first();

    if (!userPresidente) {
        return response.status(404).send({ response: "error", message: "Presidente ausente no sistema!" });
    }

    // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente ou do Suporte
    return auth.user.id_cim === userPresidente.id_cim || auth.user.id_cim === "000000"
}

// Verificar se o usuário autenticado é secretario ou vice-presidente (Adm intermediario)
async function checkIsUserSecretarioVice(auth) {
    const cargos = ["1º VICE-PRESIDENTE", "2º VICE-PRESIDENTE", "1º SECRETÁRIO", "2º SECRETÁRIO"];

    const users = await Promise.all(cargos.map(async (cargo) => {
        const user = await UserData.query().select("id_cim").where("nm_cargo", cargo).first();
        return user ? user.id_cim : null;
    }));

    const usersCIM = users.filter(userCIM => userCIM !== null);

    return usersCIM.includes(auth.user.id_cim);
}

// Verificar se o usuário autenticado é Presidente da Comissão
async function checkIsUserPresidenteComissao(idComissao, auth) {
    // Pesquisar "id_cim" na tabela de usuários da comissão
    const userPresidenteComissao = await ComissaoUsers.query()
        .where("id_comissao", idComissao)
        .where("ic_presidente", 1)
        .first();

    // Verificar se o "id_cim" do usuário autenticado é o mesmo "id_cim" do usuario Presidente da Comissão (se houver um)
    return userPresidenteComissao ? auth.user.id_cim === userPresidenteComissao.id_cim : false;
}

module.exports = { checkIsSameUser, checkIsUserPresidente, checkIsUserSecretarioVice, checkIsUserPresidenteComissao }