'use strict';

const Route = use('Route');

Route.post("user/register", "AuthController.register"); // Cadastrar usuario
Route.post("user/login", "AuthController.login"); // Logar usuario

Route.get("user/:id_cim/picture/:size", "UserDataPictureController.show"); // Mostrar foto de perfil
Route.get("acao/:id_acao/doc/:nm_doc_file", "AcaoDocController.show"); // Mostrar documento de uma ação

// Grupo de rotas protegidas que exigem autenticação JWT
Route.group(() => {
    Route.get("users", "UserDataController.index"); // Mostrar dados de todos usuarios
    Route.post("user", "UserDataController.store"); // Criar dados do usuario

    Route.get("users/cargos", "UserDataCargoController.index"); // Mostrar todos os cargos
    Route.post("user/:id_cim/cargo", "UserDataCargoController.store"); // Atribuir novo cargo
    Route.put("user/:id_cim/cargo=end", "UserDataCargoController.end"); // Finalizar um cargo
    Route.put("user/:id_cim/cargo=presidente", "UserDataCargoController.changePresidente"); // Atribuir cargo de Presidente para outro usuário

    Route.get("user/:id_cim", "UserDataController.show"); // Mostrar dados de um usuario
    //?Route.put("user/:id_cim", "UserDataController.update"); // Atualizar dados de um usuario
    Route.put("user/:id_cim/picture", "UserDataPictureController.upload"); // Atualizar foto de perfil

    Route.get("comissoes", "ComissaoController.index"); // Mostrar todas comissões
    Route.get("comissao/:id_comissao", "ComissaoController.show"); // Mostrar dados de uma comissão
    Route.put("comissao/:id_comissao", "ComissaoController.update"); // Atualizar comissão
    Route.post("comissao", "ComissaoController.store"); // Criar comissão

    Route.post("comissao/:id_comissao", "ComissaoController.addUser"); // Adicionar membro na comissão
    //Route.put("comissao/:id_comissao/cargo=presidente", "UserDataCargoController.addPresidente"); // Atribuir cargo de Presidente para um membro
    Route.delete("comissao/:id_comissao/cim=:id_cim", "ComissaoController.destroyUser"); // Remover membro da comissão

    Route.get("acoes/status=:ds_status_atual", "AcaoController.index"); // Mostrar todas as ações com filtros
    //Route.get("acoes/user=:id_cim", "AcaoController.indexUserOnly"); // Mostrar todas ações de um usuario
    Route.get("acao/:id_acao", "AcaoController.show"); // Mostrar uma ação
    Route.post("acao/tipo=:nm_tipo", "AcaoController.store"); // Criar um tipo de ação
    Route.post("acao/:id_acao/doc", "AcaoDocController.upload"); // Criar um documento anexo para uma ação já criada
    Route.put("acao/:id_acao/status=:new_status", "AcaoController.update"); // Cada tipo de ação é um envento diferente: autor, redacao, pauta, comissao, plenario, concluido / autor. analise
    //Route.post("acao/:id_acao/pauta/assinatura", "AcaoController."); // seu auth.id_cim será registrado
    //Route.post("acao/:id_acao/comissao/parecer", "AcaoController."); //so o presidente da comissão enc. será aceito
    //Route.post("acao/:id_acao/plenario/votos", "AcaoController."); // será registrado os votos do plenario, para concluir é na rota status=concluido

    //Route.delete("acao/:id_acao", "AcaoController."); // Excluir uma ação do sistema e suas dependências (docs tbm)


    // Outras rotas: 
    // - Docs publicos: Criar/atualizar/excluir

    // - Checar senhas (se o usuario precisar digitar a senha como confirmação)
    // - Checar se sou o presidente do sistema (retorna true/false)
    // - Checar se sou presidente de uma comissão especifica (retorna true/false)

    // - Trocar um ID_CIM no banco de dados todo (inclusive em fotos e rotas de imagens)
    // - Login para um usuario suporte + acesso total a ele
    // - Redefinição de senhas (em caso de emergencia)

}).middleware(['auth']);

Route.get('/', () => ({ status: "online" }));

/* Testes */
//Route.post("users/register", "AuthController.registerMany"); // Cadastrar muitos usuarios