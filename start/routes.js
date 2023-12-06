'use strict';

const Route = use('Route');

Route.post("user/login", "AuthController.login"); // Logar usuario
Route.post("user/register", "AuthController.register"); // Cadastrar usuario

Route.get("user/:id_cim/picture/:size", "UserDataPictureController.show"); // Mostrar foto de perfil

// Grupo de rotas protegidas que exigem autenticação JWT
Route.group(() => {
    Route.get("users", "UserDataController.index"); // Mostrar dados de todos usuarios
    Route.post("user", "UserDataController.store"); // Criar dados do usuario

    Route.get("users/cargos", "UserDataCargoController.index"); // Mostrar todos os cargos
    Route.post("user/:id_cim/cargo", "UserDataCargoController.store"); // Atribuir novo cargo
    Route.put("user/:id_cim/cargo=end", "UserDataCargoController.end"); // Finalizar um cargo
    Route.put("user/:id_cim/cargo=presidente", "UserDataCargoController.changePresidente"); // Atribuir cargo de Presidente para outro usuário

    Route.get("user/:id_cim", "UserDataController.show"); // Mostrar dados de um usuario
    Route.put("user/:id_cim", "UserDataController.update"); // Atualizar dados de um usuario
    Route.put("user/:id_cim/picture", "UserDataPictureController.upload"); // Atualizar foto de perfil

    Route.get("comissoes", "ComissaoController.index"); // Mostrar todas comissões
    Route.get("comissao/:id_comissao", "ComissaoController.show"); // Mostrar dados de uma comissão
    Route.put("comissao/:id_comissao", "ComissaoController.update"); // Atualizar comissão
    Route.post("comissao", "ComissaoController.store"); // Criar comissão

    Route.post("comissao/:id_comissao", "ComissaoController.addUser"); // Adicionar membro na comissão
    Route.delete("comissao/:id_comissao/cim=:id_cim", "ComissaoController.destroyUser"); // Remover membro da comissão

}).middleware(['auth']);

Route.get('/', () => ({ status: "online" }));

/* Testes */
//Route.post("users/register", "AuthController.registerMany"); // Cadastrar muitos usuarios