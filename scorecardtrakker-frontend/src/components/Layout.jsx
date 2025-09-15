import React, { useState } from "react";
import {
  Box,
  Toolbar,
  AppBar,
  Typography,
  IconButton,
  useMediaQuery,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import { Routes, Route, Navigate } from "react-router-dom";
import theme from "../theme";
import logo from "../logo.png";
import MainDrawer from "../components/MainDrawer";
import JobRoles from "../components/JobRoles";
import AddJobRole from "../components/AddJobRole";
import EditJobRole from "../components/EditJobRole";
import JobRoleView from "../components/JobRoleView";
import EmployeeSettings from "./EmployeeSettings";
import Employees from "./Employees";
import AddEmployee from "./AddEmployee";
import EditEmployee from "./EditEmployee";
import ViewEmployee from "./ViewEmployee";
import JobRolesSettings from "./JobRolesSettings";
import RoleLevelSettings from "./RoleLevelSettings";
import RolesLevels from "./RolesLevels";
import AddRoleLevel from "./AddRoleLevel";
import EditRoleLevel from "./EditRoleLevel";
import Account from "./Account";
import Dashboard from "./Dashboard";

import ScorecardTemplateSettings from "./ScorecardTemplateSettings";
import Scorecards from "./Scorecards";
import MyScorecards from "./MyScorecards";
import AddScorecard from "./AddScorecard";
import EditScorecard from "./EditScorecard";
import ViewScorecard from "./ViewScorecard";
import EvaluateScorecard from "./EvaluateScorecard";
import ScorecardHierarchy from "./ScorecardHierarchy";
import AuditAndHistory from "./AuditAndHistory";

function Layout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isDrawerOpen, setIsDrawerOpen] = useState(true); // State to control drawer visibility
  const isSmallScreen = useMediaQuery(theme.breakpoints.down("sm"));

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const handleDrawerVisibility = () => {
    setIsDrawerOpen(!isDrawerOpen); // Toggle drawer visibility
  };

  return (
    <Box sx={{ display: "flex" }}>
      <AppBar position="fixed" sx={{ zIndex: theme.zIndex.drawer + 1 }}>
        <Toolbar>
          {/* Menu Icon for both small screens (mobile drawer) and large screens (toggle visibility) */}
          <IconButton
            color="inherit"
            onClick={
              isSmallScreen ? handleDrawerToggle : handleDrawerVisibility
            }
            edge="start"
            sx={{ mr: 2 }}
          >
            <MenuIcon />
          </IconButton>
          <img
            src={logo}
            alt="Scorecard Trakker Logo"
            style={{ width: 35, marginRight: 8 }}
          />
          <Typography variant="h6" noWrap>
            SCORECARDTRAKKER
          </Typography>
        </Toolbar>
      </AppBar>

      <MainDrawer
        mobileOpen={mobileOpen}
        handleDrawerToggle={handleDrawerToggle}
        isDrawerOpen={isDrawerOpen}
        toggleDrawer={handleDrawerVisibility}
      />

      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${isDrawerOpen ? 240 : 0}px)` }, // Adjust main content width
          transition: "width 0.3s", // Smooth transition for main content
        }}
      >
        <Toolbar />
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/settings/job-roles" element={<JobRolesSettings />} />
          <Route path="/job-roles" element={<JobRoles />} />
          <Route path="/job-roles/add" element={<AddJobRole />} />
          <Route
            path="/job-roles/edit/:job_role_unique_id"
            element={<EditJobRole />}
          />
          <Route
            path="/job-roles/view/:job_role_unique_id"
            element={<JobRoleView />}
          />
          <Route
            path="/settings/employee-template"
            element={<EmployeeSettings />}
          />
          <Route
            path="/employee-management/employees"
            element={<Employees />}
          />
          <Route path="/employees/add-employee" element={<AddEmployee />} />
          <Route
            path="/employees/edit/:employee_unique_id"
            element={<EditEmployee />}
          />
          <Route
            path="/employees/view/:employee_unique_id"
            element={<ViewEmployee />}
          />
          <Route
            path="/settings/level-template-settings"
            element={<RoleLevelSettings />}
          />
          <Route path="/roles/levels" element={<RolesLevels />} />
          <Route
            path="/role-levels/add-role-level"
            element={<AddRoleLevel />}
          />
          <Route
            path="/role-levels/edit/:level_unique_id"
            element={<EditRoleLevel />}
          />
          <Route path="/settings/account" element={<Account />} />
          <Route
            path="/settings/scorecard-template"
            element={<ScorecardTemplateSettings />}
          />
          <Route path="/my-scorecards" element={<MyScorecards />} />
          <Route path="/scorecards/add" element={<AddScorecard />} />
          <Route
            path="/scorecards/evaluate/:scorecard_unique_id"
            element={<EvaluateScorecard />}
          />
          <Route
            path="/scorecards/edit/:scorecard_unique_id"
            element={<EditScorecard />}
          />
          <Route
            path="/scorecards/view/:scorecard_unique_id"
            element={<ViewScorecard />}
          />
          <Route path="/scorecards" element={<Scorecards />} />
          <Route path="/scorecards/hierarchy" element={<ScorecardHierarchy />} />
          <Route path="/audit-history" element={<AuditAndHistory />} />

          {/* <Route path="/settings/employee" element={<Settings />} /> */}
        </Routes>
      </Box>
    </Box>
  );
}

export default Layout;
