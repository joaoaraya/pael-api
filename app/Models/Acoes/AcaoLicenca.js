const Model = use('Model')

class AcaoLicenca extends Model {
    static get table() {
        return 'tb_acao_licenca'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoLicenca
