const Model = use('Model')

class Acao extends Model {
    static get table() {
        return 'tb_acao'; // Nome da tabela do banco de dados
    }

}

module.exports = Acao
