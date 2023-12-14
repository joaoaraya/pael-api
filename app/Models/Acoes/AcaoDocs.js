const Model = use('Model')

class AcaoDocs extends Model {
    static get table() {
        return 'tb_acao_docs'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoDocs
