'use strict';

const Route = use('Route');


Route.post("user/register", "AuthController.register"); // Cadastrar usuário (MUDAR SÓ O PRESIDENTE PODE REGISTRAR NOVOS USUARIOS)

Route.post("user/login", "AuthController.login"); // Logar usuário

Route.get("user/:id_cim/picture/:size", "UserDataPictureController.show"); // Mostrar foto de perfil
Route.get("acao/:id_acao/doc/:nm_doc_file", "AcaoDocController.show"); // Mostrar documento de uma ação
Route.get("doc/:nm_doc_file", "PublicDocController.show"); // Mostrar um documento

// Grupo de rotas protegidas que exigem autenticação JWT
Route.group(() => {
    Route.get("users", "UserDataController.index"); // Mostrar dados de todos usuarios
    Route.post("user", "UserDataController.store"); // Criar dados do usuário

    Route.get("user/:id_cim", "UserDataController.show"); // Mostrar dados de um usuário
    //Route.put("user/:id_cim", "UserDataController.update"); // Atualizar dados de um usuário
    Route.put("user/:id_cim/picture", "UserDataPictureController.upload"); // Atualizar foto de perfil

    Route.get("users/cargos", "UserDataCargoController.index"); // Mostrar todos os cargos
    Route.post("user/:id_cim/cargo", "UserDataCargoController.store"); // Atribuir novo cargo
    Route.put("user/:id_cim/cargo=end", "UserDataCargoController.end"); // Finalizar um cargo
    Route.put("user/:id_cim/cargo=presidente", "UserDataCargoController.changePresidente"); // Atribuir cargo de Presidente para outro usuário


    Route.get("comissoes", "ComissaoController.index"); // Mostrar todas comissões
    Route.get("comissao/:id_comissao", "ComissaoController.show"); // Mostrar dados de uma comissão
    Route.put("comissao/:id_comissao", "ComissaoController.updateNome"); // Atualizar nome da comissão
    //Route.put("comissao/:id_comissao/ativa=:ic_ativo", "ComissaoController.updateAtivo"); // Atualizar atividade da comissão
    Route.post("comissao", "ComissaoController.store"); // Criar comissão

    Route.post("comissao/:id_comissao", "ComissaoController.addUser"); // Adicionar membro na comissão
    //Route.put("comissao/:id_comissao/cargo=presidente", "UserDataCargoController.addPresidente"); // Atribuir cargo de Presidente para um membro
    Route.delete("comissao/:id_comissao/cim=:id_cim", "ComissaoController.destroyUser"); // Remover membro da comissão


    Route.get("acoes/status=:ds_status_atual", "AcaoController.index"); // Mostrar todas as ações com filtros
    Route.get("acoes/by=me", "AcaoController.indexByUser"); // Mostrar todas as ações que usuário logado é autor
    Route.get("acoes/to=me", "AcaoController.indexToUser"); // Mostrar todas as ações pendentes que dependem do usuário logado
    Route.get("acao/:id_acao", "AcaoController.show"); // Mostrar uma ação
    Route.get("acao/:nm_tipo/:nm_subtipo", "AcaoController.showDetails"); // Mostrar detalhes de um tipo de proposta ou emenda
    Route.post("acao/tipo=:nm_tipo", "AcaoController.store"); // Criar um tipo de ação
    Route.post("acao/:id_acao/doc", "AcaoDocController.upload"); // Criar um documento anexo para uma ação já criada

    Route.put("acao/:id_acao/status=:new_status", "AcaoController.update"); // Atualizar status de cada tipo de ação
    Route.post("acao/:id_acao/pauta/assinatura", "AcaoController.pautaAssinatura"); // Usuário registrar assinatura
    Route.post("acao/:id_acao/comissao/parecer", "AcaoController.comissaoParecer"); // Presidente da comissão enviar parecer
    Route.post("acao/:id_acao/plenario/votos", "AcaoController.plenarioVotos"); // Registrar votos do plenario *Para concluir é na rota status=concluido
    Route.delete("acao/:id_acao", "AcaoController.destroy"); // Excluir uma ação do sistema e suas dependências (docs tbm)


    Route.get("docs", "PublicDocController.index"); // Mostrar lista de documentos publicos
    Route.post("doc", "PublicDocController.upload"); // Criar um novo doc
    Route.put("doc/:nm_doc_file", "PublicDocController.update"); // Atualizar nome do doc
    Route.delete("doc/:nm_doc_file", "PublicDocController.destroy"); // Deletar um doc

    // Outras rotas: 

    Route.get("check/user/password", "CheckController.password"); // Checar se minha senha está correta (se o usuário precisar digitar a senha como confirmação)
    Route.get("check/user/presidente", "CheckController.presidente"); // Checar se sou o presidente do sistema (retorna true/false)
    Route.get("check/user/presidente/comissao=:id_comissao", "CheckController.presidenteComissao"); // Checar se sou presidente de uma comissão especifica (retorna true/false)
    Route.get("check/user/autor/cim=:id_cim", "CheckController.autor"); // Checar se sou o autor de algo (retorna true/false)

    Route.put("user/:id_cim/password", "UserDataController.updatePassword"); // Mudar senha de um usuário (em caso de emergencia)
    //Route.put("user/cim", "UserDataController."); // Trocar um ID_CIM no banco de dados todo (inclusive em fotos e rotas de imagens)

}).middleware(['auth']);

Route.get('/', () => ({ status: "online" }));

/* Testes */
//Route.post("users/register", "AuthController.registerMany"); // Cadastrar muitos usuarios