const Model = use('Model')

class AcaoPropostaTipo extends Model {
    static get table() {
        return 'tb_proposta_tipo'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoPropostaTipo
