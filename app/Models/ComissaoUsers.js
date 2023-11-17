const Model = use('Model')

class ComissaoUsers extends Model {
    static get table() {
        return 'tb_comissao_users'; // Nome da tabela do banco de dados
    }

}

module.exports = ComissaoUsers
