const Model = use('Model')

class AcaoProposta extends Model {
    static get table() {
        return 'tb_acao_proposta'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoProposta
