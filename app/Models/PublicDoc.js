const Model = use('Model')

class PublicDoc extends Model {
    static get table() {
        return 'tb_public_doc'; // Nome da tabela do banco de dados
    }

}

module.exports = PublicDoc
