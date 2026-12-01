package app.security;

import app.daos.UserDAO;
import app.dtos.UserDTO;
import app.entities.User;
import app.enums.Role;
import app.server.Setup;
import io.javalin.http.Context;
import io.javalin.http.ForbiddenResponse;
import io.javalin.http.UnauthorizedResponse;
import io.javalin.security.RouteRole;
import jakarta.persistence.EntityManager;
import jakarta.persistence.EntityManagerFactory;

import java.util.Set;

/**
 * Purpose: To handle security in the API at the route level
 *  Author: Jon Bertelsen
 */

public class AccessService implements IAccessService {

    private final EntityManagerFactory emf = Setup.em.getEntityManagerFactory();
    SecurityService securityController = SecurityService.getInstance();

    // ________________________________________________________

    /**
     * This method checks if the user has the necessary roles to access the route.
     * @param ctx
     */
    public void accessHandler(Context ctx) {

        // If no roles are specified on the endpoint, then anyone can access the route
        if (ctx.routeRoles().isEmpty() || ctx.routeRoles().contains(Role.ANYONE)){
           return;
        }

        // Check if the user is authenticated
        try {
            securityController.authenticate().handle(ctx);
        } catch (UnauthorizedResponse e) {
            throw new UnauthorizedResponse(e.getMessage());
        } catch (Exception e) {
            throw new UnauthorizedResponse("You need to log in, or your session has expired.");
        }

        // Check if the user has the necessary roles to access the route
        UserDTO userDTO = ctx.attribute("user");
        assert userDTO != null;
        try (EntityManager reader = emf.createEntityManager()) {
            User user = new UserDAO(reader).getById(userDTO.getId());
            Set<RouteRole> allowedRoles = ctx.routeRoles(); // roles allowed for the current route
            if (!securityController.authorize(user, allowedRoles)) {
                // Logged in but without the right role: 403, so the frontend does not mistake it for an expired session.
                throw new ForbiddenResponse("Unauthorized with roles: " + user.getRoles() + ". Needed roles are: " + allowedRoles);
            }
        }
    }
}
