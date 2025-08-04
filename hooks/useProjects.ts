/**
 * 项目管理Hook
 */
import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import apiClient, { Project, ProjectCreateRequest, ProjectUpdateRequest } from '@/lib/api-client';

interface UseProjectsReturn {
  projects: Project[];
  loading: boolean;
  createProject: (data: ProjectCreateRequest) => Promise<Project>;
  updateProject: (id: string, data: ProjectUpdateRequest) => Promise<Project>;
  deleteProject: (id: string) => Promise<void>;
  getProject: (id: string) => Promise<Project>;
  refreshProjects: () => Promise<void>;
}

export function useProjects(): UseProjectsReturn {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  // 获取项目列表
  const fetchProjects = async () => {
    try {
      setLoading(true);
      const projectList = await apiClient.getProjects();
      setProjects(projectList);
    } catch (error: any) {
      const message = error.response?.data?.error?.message || error.message || '获取项目列表失败';
      toast.error(message);
    } finally {
      setLoading(false);
    }
  };

  // 初始化时获取项目列表
  useEffect(() => {
    if (apiClient.isAuthenticated()) {
      fetchProjects();
    } else {
      setLoading(false);
    }
  }, []);

  // 创建项目
  const createProject = async (data: ProjectCreateRequest): Promise<Project> => {
    try {
      const newProject = await apiClient.createProject(data);
      setProjects(prev => [newProject, ...prev]);
      toast.success('项目创建成功');
      return newProject;
    } catch (error: any) {
      const message = error.response?.data?.error?.message || error.message || '创建项目失败';
      toast.error(message);
      throw error;
    }
  };

  // 更新项目
  const updateProject = async (id: string, data: ProjectUpdateRequest): Promise<Project> => {
    try {
      const updatedProject = await apiClient.updateProject(id, data);
      setProjects(prev => 
        prev.map(project => 
          project.id === id ? updatedProject : project
        )
      );
      toast.success('项目更新成功');
      return updatedProject;
    } catch (error: any) {
      const message = error.response?.data?.error?.message || error.message || '更新项目失败';
      toast.error(message);
      throw error;
    }
  };

  // 删除项目
  const deleteProject = async (id: string): Promise<void> => {
    try {
      await apiClient.deleteProject(id);
      setProjects(prev => prev.filter(project => project.id !== id));
      toast.success('项目删除成功');
    } catch (error: any) {
      const message = error.response?.data?.error?.message || error.message || '删除项目失败';
      toast.error(message);
      throw error;
    }
  };

  // 获取单个项目
  const getProject = async (id: string): Promise<Project> => {
    try {
      return await apiClient.getProject(id);
    } catch (error: any) {
      const message = error.response?.data?.error?.message || error.message || '获取项目失败';
      toast.error(message);
      throw error;
    }
  };

  // 刷新项目列表
  const refreshProjects = async (): Promise<void> => {
    await fetchProjects();
  };

  return {
    projects,
    loading,
    createProject,
    updateProject,
    deleteProject,
    getProject,
    refreshProjects,
  };
}
