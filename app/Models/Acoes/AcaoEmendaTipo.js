const Model = use('Model')

class AcaoEmendaTipo extends Model {
    static get table() {
        return 'tb_emenda_tipo'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoEmendaTipo
