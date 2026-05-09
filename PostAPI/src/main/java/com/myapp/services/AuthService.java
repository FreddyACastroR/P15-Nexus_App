package com.myapp.services;

import com.myapp.dao.UserDAO;
import com.myapp.dto.AuthResponse;
import com.myapp.models.User;
import com.myapp.utils.JWTUtils;
import com.myapp.utils.PasswordUtils;

public class AuthService {
    private final UserDAO userDAO = new UserDAO();

    public User register(String name, String email, String password) throws Exception {
        if (userDAO.findByEmail(email) != null) {
            throw new Exception("El correo ya esta registrado");
        }
        User user = new User(name, email, PasswordUtils.hashPassword(password));
        userDAO.insert(user);
        return user;
    }

    public AuthResponse login(String email, String password) throws Exception {
        User user = userDAO.findByEmail(email);
        if (user == null || !PasswordUtils.checkPassword(password, user.getPassword())) {
            throw new Exception("Credenciales invalidas");
        }
        String token = JWTUtils.generateToken(user.getId(), user.getEmail());
        return new AuthResponse(token, user.getName(), user.getId());
    }

    public User getUserById(String id) {
        return userDAO.findById(id);
    }
}
