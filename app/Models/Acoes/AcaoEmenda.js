const Model = use('Model')

class AcaoEmenda extends Model {
    static get table() {
        return 'tb_acao_emenda'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoEmenda
