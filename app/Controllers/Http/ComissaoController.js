'use strict';

// Dados e funções para esta tabela
const Comissao = use('App/Models/Comissao');
const ComissaoUsers = use('App/Models/ComissaoUsers');
const UserData = use('App/Models/UserData');

class ComissaoController {

    /* Mostrar dados de todas as comissões */
    async index({ response, auth }) {
        try {
            // Liste todas comissões ativas em ordem alfabetica
            const comissoes = await Comissao.query()
                .select("id", "nm_comissao")
                .where("ic_ativo", 1)
                .orderBy("nm_comissao", "asc")
                .fetch();

            const comissoesData = await Promise.all(comissoes.rows.map(async (comissao) => {
                // Liste todos os membros da comissao selecionada e mostre o presidente em primeiro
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
                    const membro = {
                        nome: userData ? userData.nm_pessoa : 'NOME',
                        presidente: comissaoUser.ic_presidente === 1,
                        fotoURL: userData ? userData.ds_foto_url : 'img.jpg'
                    }
                    membros.push(membro);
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


    /* Criar dados */
    async store({ request, response }) {

    }

    /* Mostrar linha específica */
    async show({ params, auth, response }) {

    }

    /* Atualizar dados específicos */
    async update({ params, request, response, auth }) {

    }

    /* Deletar dados */
    async destroy({ params, request, response }) {

    }
}

module.exports = ComissaoController