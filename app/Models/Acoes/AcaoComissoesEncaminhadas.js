const Model = use('Model')

class AcaoComissoesEncaminhadas extends Model {
    static get table() {
        return 'tb_acao_comissoes_encaminhadas'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoComissoesEncaminhadas
