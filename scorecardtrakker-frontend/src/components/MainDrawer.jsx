import React, { useState, useMemo, useCallback } from "react";
import {
  Box,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Avatar,
  Typography,
  Drawer,
  Collapse,
} from "@mui/material";
import { Link, useLocation, useNavigate } from "react-router-dom";
import DashboardIcon from "@mui/icons-material/Dashboard";
import AssignmentIcon from "@mui/icons-material/Assignment";
import ExitToAppIcon from "@mui/icons-material/ExitToApp";
import AssignmentIndIcon from "@mui/icons-material/AssignmentInd";
import ExpandLess from "@mui/icons-material/ExpandLess";
import ExpandMore from "@mui/icons-material/ExpandMore";
import useAuth from "../hooks/UseAuth";
import FiberManualRecordOutlinedIcon from "@mui/icons-material/FiberManualRecordOutlined";
import SettingsIcon from "@mui/icons-material/Settings";
import BuildIcon from '@mui/icons-material/Build';
import HistoryIcon from '@mui/icons-material/History';

// Constants
const DRAWER_WIDTH = 240;
const SUB_ITEM_ICON = <FiberManualRecordOutlinedIcon fontSize="small" />;

// Utility functions
const stringToColor = (string) => {
  let hash = 0;
  for (let i = 0; i < string.length; i++) {
    hash = string.charCodeAt(i) + ((hash << 5) - hash);
  }
  let color = "#";
  for (let i = 0; i < 3; i++) {
    const value = (hash >> (i * 8)) & 0xff;
    color += ("00" + value.toString(16)).slice(-2);
  }
  return color;
};

const getUserDisplayInfo = (user) => {
  const fullName = `${user.first_name || "User"} ${user.last_name || ""}`.trim();
  const initials = `${user.first_name?.[0] || "U"}${user.last_name?.[0] || ""}`.toUpperCase();
  const userIdentifier = user.id?.toString() || user.username || "default";
  const avatarColor = stringToColor(userIdentifier);
  
  return { fullName, initials, avatarColor };
};

// Menu configuration
const MENU_ITEMS = [
  { text: "Dashboard", icon: <DashboardIcon />, path: "/dashboard" },
  {
    text: "Roles",
    icon: <AssignmentIcon />,
    subItems: [
      { text: "Role Levels", icon: SUB_ITEM_ICON, path: "/roles/levels" },
      { text: "All Roles", icon: SUB_ITEM_ICON, path: "/job-roles" },
    ],
  },
  {
    text: "Employee Management",
    icon: <AssignmentIndIcon />,
    subItems: [
      { text: "Employees", icon: SUB_ITEM_ICON, path: "/employee-management/employees" },
    ],
  },
  {
    text: "Scorecard Management",
    icon: <AssignmentIcon />,
    subItems: [
      { text: "Scorecards", icon: SUB_ITEM_ICON, path: "/scorecards" },
      { text: "My Scorecards", icon: SUB_ITEM_ICON, path: "/my-scorecards" },
    ],
  },
  {
    text: "Audit and History",
    icon: <HistoryIcon />,
    path: "/audit-history",
  },
  {
    text: "Custom Fields",
    icon: <BuildIcon />,
    subItems: [
      { text: "Level Template Settings", icon: SUB_ITEM_ICON, path: "/settings/level-template-settings" },
      { text: "Job Roles Template Settings", icon: SUB_ITEM_ICON, path: "/settings/job-roles" },
      { text: "Employee Template Settings", icon: SUB_ITEM_ICON, path: "/settings/employee-template" },
      { text: "Scorecard Template Settings", icon: SUB_ITEM_ICON, path: "/settings/scorecard-template" },
    ],
  },
  {
    text: "Settings",
    icon: <SettingsIcon />,
    subItems: [
      { text: "Account", icon: SUB_ITEM_ICON, path: "/settings/account" },
    ],
  },
];

// Styled components
const drawerStyles = {
  nav: (isDrawerOpen) => ({
    width: { sm: isDrawerOpen ? DRAWER_WIDTH : 0 },
    flexShrink: { sm: 0 },
  }),
  mobileDrawer: {
    display: { xs: "block", sm: "none" },
    "& .MuiDrawer-paper": { 
      boxSizing: "border-box", 
      width: DRAWER_WIDTH 
    },
  },
  permanentDrawer: (isDrawerOpen) => ({
    display: { xs: "none", sm: "block" },
    "& .MuiDrawer-paper": {
      boxSizing: "border-box",
      width: isDrawerOpen ? DRAWER_WIDTH : 0,
      transition: "width 0.3s",
    },
  }),
  drawerContent: {
    overflow: "auto", 
    mt: 8 
  },
  userListItem: {
    marginBottom: 3 
  },
  avatar: {
    marginRight: 2 
  },
  menuItem: {
    cursor: "pointer",
    color: "rgba(0, 0, 0, 0.7)",
    "&.Mui-selected": {
      fontWeight: "bold",
      bgcolor: "rgba(0, 0, 0, 0.1)",
    },
    "&:hover": { 
      bgcolor: "rgba(0, 0, 0, 0.05)" 
    },
  },
  subMenuItem: {
    pl: 4,
    cursor: "pointer",
    color: "black",
    "&.Mui-selected": { 
      bgcolor: "rgba(0, 0, 0, 0.1)" 
    },
    "&:hover": {
      bgcolor: "rgba(0, 0, 0, 0.1)",
      color: "black",
    },
  },
  logoutItem: {
    cursor: "pointer",
    "&:hover": { 
      bgcolor: "rgba(0, 0, 0, 0.05)" 
    },
  },
};

// Sub-components
const UserProfile = React.memo(({ user }) => {
  const { fullName, initials, avatarColor } = getUserDisplayInfo(user);
  
  return (
    <ListItem sx={drawerStyles.userListItem}>
      <Avatar sx={{ ...drawerStyles.avatar, bgcolor: avatarColor }}>
        {initials}
      </Avatar>
      <Typography variant="subtitle1">{fullName}</Typography>
    </ListItem>
  );
});

const SubMenuItem = React.memo(({ subItem, location }) => {
  const isSelected = location.pathname === subItem.path;
  
  return (
    <ListItem
      button
      component={Link}
      to={subItem.path}
      selected={isSelected}
      sx={{
        ...drawerStyles.subMenuItem,
        fontWeight: isSelected ? "bold" : "normal",
      }}
    >
      <ListItemIcon sx={{ minWidth: 30, color: "inherit" }}>
        {subItem.icon}
      </ListItemIcon>
      <ListItemText primary={subItem.text} />
    </ListItem>
  );
});

const MenuItem = React.memo(({ item, location, openMenus, onToggle }) => {
  const isSubmenuActive = item.subItems?.some(subItem => location.pathname === subItem.path);
  const isOpen = openMenus[item.text] || isSubmenuActive;
  const isSelected = location.pathname === item.path;

  return (
    <React.Fragment>
      <ListItem
        component="button"
        onClick={() => onToggle(item)}
        selected={isSelected}
        sx={{
          ...drawerStyles.menuItem,
          fontWeight: isSelected || isSubmenuActive ? "bold" : "normal",
        }}
      >
        <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
          {item.icon}
        </ListItemIcon>
        <ListItemText primary={item.text} />
        {item.subItems && (isOpen ? <ExpandLess /> : <ExpandMore />)}
      </ListItem>

      {item.subItems && (
        <Collapse in={isOpen} timeout="auto" unmountOnExit>
          <List component="div" disablePadding>
            {item.subItems.map((subItem) => (
              <SubMenuItem 
                key={subItem.text} 
                subItem={subItem} 
                location={location} 
              />
            ))}
          </List>
        </Collapse>
      )}
    </React.Fragment>
  );
});

const LogoutItem = React.memo(({ onLogout }) => (
  <ListItem button onClick={onLogout} sx={drawerStyles.logoutItem}>
    <ListItemIcon sx={{ minWidth: 40, color: "inherit" }}>
      <ExitToAppIcon />
    </ListItemIcon>
    <ListItemText primary="Logout" />
  </ListItem>
));

// Main component
const MainDrawer = ({
  mobileOpen,
  handleDrawerToggle,
  isDrawerOpen,
  toggleDrawer, // Unused prop - consider removing
}) => {
  const location = useLocation();
  const navigate = useNavigate();
  const [openMenus, setOpenMenus] = useState({});
  const { auth, logout } = useAuth();

  // Memoized user data
  const user = useMemo(() => auth?.user || {}, [auth?.user]);
  
  // Get user role with fallback
  const userRole = useMemo(() => 
    user.user_role || user.role || user.user_type || "User", 
    [user.user_role, user.role, user.user_type]
  );

  // Filter menu items based on user role
  const filteredMenuItems = useMemo(() => {
    if (userRole.toLowerCase() === "admin") {
      return MENU_ITEMS;
    }
    return MENU_ITEMS.filter(item => 
      ["Dashboard", "Organizational Chart", "Settings"].includes(item.text)
    );
  }, [userRole]);

  // Callbacks
  const handleToggle = useCallback((item) => {
    setOpenMenus(prev => ({ ...prev, [item.text]: !prev[item.text] }));
    if (item.path) {
      navigate(item.path);
    }
  }, [navigate]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    logout?.(); // Use the logout function from auth hook if available
    navigate("/signin");
  }, [logout, navigate]);

  // Memoized drawer content
  const drawerContent = useMemo(() => (
    <Box sx={drawerStyles.drawerContent}>
      <List>
        <UserProfile user={user} />
        
        {filteredMenuItems.map((item) => (
          <MenuItem
            key={item.text}
            item={item}
            location={location}
            openMenus={openMenus}
            onToggle={handleToggle}
          />
        ))}

        <LogoutItem onLogout={handleLogout} />
      </List>
    </Box>
  ), [user, filteredMenuItems, location, openMenus, handleToggle, handleLogout]);

  return (
    <Box component="nav" sx={drawerStyles.nav(isDrawerOpen)}>
      {/* Mobile Drawer */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={drawerStyles.mobileDrawer}
      >
        {drawerContent}
      </Drawer>

      {/* Permanent Drawer */}
      <Drawer
        variant="permanent"
        sx={drawerStyles.permanentDrawer(isDrawerOpen)}
        open={isDrawerOpen}
      >
        {isDrawerOpen && drawerContent}
      </Drawer>
    </Box>
  );
};

export default MainDrawer;
