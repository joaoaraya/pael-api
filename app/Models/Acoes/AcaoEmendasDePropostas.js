const Model = use('Model')

class AcaoEmendasDePropostas extends Model {
    static get table() {
        return 'tb_acao_emendas_de_propostas'; // Nome da tabela do banco de dados
    }

}

module.exports = AcaoEmendasDePropostas
