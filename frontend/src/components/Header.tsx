/**
 * Header component with user avatar and sign-out
 */

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AppBar,
  Avatar,
  Box,
  IconButton,
  Menu,
  MenuItem,
  Toolbar,
  Typography,
  ListItemIcon,
  ListItemText,
  Tooltip,
} from "@mui/material";
import LogoutIcon from "@mui/icons-material/Logout";
import SettingsIcon from "@mui/icons-material/Settings";
import RssFeedIcon from "@mui/icons-material/RssFeed";
import MenuIcon from "@mui/icons-material/Menu";
import { useAuth } from "../contexts/AuthContext";

export function Header({
  sidebarOpen,
  onToggleSidebar,
}: {
  sidebarOpen: boolean;
  onToggleSidebar: () => void;
}) {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);

  const handleMenuOpen = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleLogout = async () => {
    handleMenuClose();
    await logout();
    navigate("/signin");
  };

  const handleSettings = () => {
    handleMenuClose();
    navigate("/settings");
  };

  const handleLogoClick = () => {
    navigate("/posts");
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <AppBar position="sticky" color="default" elevation={1}>
      <Toolbar>
        <Tooltip title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}>
          <IconButton
            onClick={onToggleSidebar}
            edge="start"
            aria-label="toggle sidebar"
            aria-expanded={sidebarOpen}
            aria-controls={sidebarOpen ? "feed-navigation" : undefined}
            sx={{ mr: 1, minWidth: 44, minHeight: 44 }}
          >
            <MenuIcon />
          </IconButton>
        </Tooltip>
        {/* Logo */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            cursor: "pointer",
            flexGrow: 1,
          }}
          onClick={handleLogoClick}
        >
          <RssFeedIcon color="primary" sx={{ mr: 1 }} />
          <Typography
            variant="h6"
            component="span"
            sx={{
              fontWeight: 600,
            }}
          >
            Almanac
          </Typography>
        </Box>

        {/* User Menu */}
        {user && (
          <>
            <IconButton onClick={handleMenuOpen} data-testid="user-avatar" sx={{ p: 0.5 }}>
              <Avatar
                alt={user.name || user.email}
                src={user.avatarUrl || undefined}
                sx={{ width: 36, height: 36 }}
              >
                {(user.name || user.email).charAt(0).toUpperCase()}
              </Avatar>
            </IconButton>

            <Menu
              anchorEl={anchorEl}
              open={Boolean(anchorEl)}
              onClose={handleMenuClose}
              transformOrigin={{ horizontal: "right", vertical: "top" }}
              anchorOrigin={{ horizontal: "right", vertical: "bottom" }}
            >
              <Box sx={{ px: 2, py: 1 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 600,
                  }}
                >
                  {user.name || "User"}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    color: "text.secondary",
                  }}
                >
                  {user.email}
                </Typography>
              </Box>

              <MenuItem onClick={handleSettings}>
                <ListItemIcon>
                  <SettingsIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Settings</ListItemText>
              </MenuItem>

              <MenuItem onClick={handleLogout}>
                <ListItemIcon>
                  <LogoutIcon fontSize="small" />
                </ListItemIcon>
                <ListItemText>Sign out</ListItemText>
              </MenuItem>
            </Menu>
          </>
        )}
      </Toolbar>
    </AppBar>
  );
}

export default Header;
