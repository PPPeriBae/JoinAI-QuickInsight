import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Minus,
  Edit2,
  Check,
  X,
  Copy
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface TreeNode {
  id: string;
  title: string;
  children: TreeNode[];
  expanded: boolean;
  level: number;
}

interface TreeOutlineEditorProps {
  data: TreeNode[];
  onChange: (data: TreeNode[]) => void;
  onSubmit?: (data: TreeNode[]) => void;
  readonly?: boolean;  // ✅ 新增：只读模式
  onCopy?: () => void;  // ✅ 新增：复制回调
}

interface TreeNodeItemProps {
  node: TreeNode;
  onToggle: (id: string) => void;
  onEdit: (id: string, newTitle: string) => void;
  onAdd: (parentId: string) => void;
  onDelete: (id: string) => void;
  readonly?: boolean;  // ✅ 新增：只读模式
}

const TreeNodeItem: React.FC<TreeNodeItemProps> = ({
  node,
  onToggle,
  onEdit,
  onAdd,
  onDelete,
  readonly = false  // ✅ 新增：只读模式，默认为false
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [editValue, setEditValue] = useState(node.title);

  const handleSave = () => {
    onEdit(node.id, editValue);
    setIsEditing(false);
  };

  const handleCancel = () => {
    setEditValue(node.title);
    setIsEditing(false);
  };

  const canAddChildren = node.level < 3;
  const hasChildren = node.children.length > 0;

  return (
    <div className="w-full">
      <div 
        className={cn(
          "flex items-center gap-2 py-1.5 px-2 rounded-md hover:bg-accent/50 group transition-colors",
          `ml-${node.level * 4}`
        )}
        style={{ marginLeft: `${node.level * 12}px` }}
      >
        {/* Expand/Collapse Button */}
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0 shrink-0 bg-blue-50 border-blue-200 hover:bg-blue-100 dark:bg-blue-950 dark:border-blue-800 dark:hover:bg-blue-900"
          onClick={() => onToggle(node.id)}
          disabled={!hasChildren}
        >
          {hasChildren ? (
            node.expanded ? (
             <ChevronDown className="h-4 w-4 text-blue-700 dark:text-blue-300" />
            ) : (
              <ChevronRight className="h-4 w-4 text-blue-700 dark:text-blue-300" />
            )
          ) : (
            <div className="w-4 h-4" />
          )}
        </Button>

        {/* Node Content */}
        <div className="flex-1 flex items-center gap-2">
          {isEditing ? (
            <div className="flex items-center gap-2 flex-1">
              <Input
                value={editValue}
                onChange={(e) => setEditValue(e.target.value)}
                className="h-8 text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleSave();
                  if (e.key === 'Escape') handleCancel();
                }}
                autoFocus
              />
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 bg-green-100 border border-green-400 hover:bg-green-200 dark:bg-green-900 dark:border-green-600 dark:hover:bg-green-800"
                onClick={handleSave}
              >
                <Check className="h-3 w-3 text-green-800 dark:text-green-200" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                className="h-6 w-6 p-0 bg-red-50 border-red-200 hover:bg-red-100 dark:bg-red-950 dark:border-red-800 dark:hover:bg-red-900"
                onClick={handleCancel}
              >
                <X className="h-3 w-3 text-red-700 dark:text-red-300" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center gap-2 flex-1">
              <span className="text-sm font-medium">{node.title}</span>
              {/* ✅ 只读模式下隐藏所有编辑按钮 */}
              {!readonly && (
                <div className="opacity-70 group-hover:opacity-100 flex gap-1 transition-opacity">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 bg-blue-50 border-blue-200 hover:bg-blue-100 dark:bg-blue-950 dark:border-blue-800 dark:hover:bg-blue-900"
                    onClick={() => setIsEditing(true)}
                  >
                      <Edit2 className="h-3 w-3 text-blue-700 dark:text-blue-300" />
                  </Button>
                  {canAddChildren && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 bg-green-50 border-green-200 hover:bg-green-100 dark:bg-green-950 dark:border-green-800 dark:hover:bg-green-900"
                      onClick={() => onAdd(node.id)}
                    >
                      <Plus className="h-3 w-3 text-green-700 dark:text-green-300" />
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 bg-red-50 border-red-200 hover:bg-red-100 dark:bg-red-950 dark:border-red-800 dark:hover:bg-red-900"
                    onClick={() => onDelete(node.id)}
                  >
                      <Minus className="h-3 w-3 text-red-700 dark:text-red-300" />
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Children */}
      {node.expanded && hasChildren && (
        <div>
          {node.children.map((child) => (
            <TreeNodeItem
              key={child.id}
              node={child}
              onToggle={onToggle}
              onEdit={onEdit}
              onAdd={onAdd}
              onDelete={onDelete}
              readonly={readonly}  // ✅ 传递readonly prop给子节点
            />
          ))}
        </div>
      )}
    </div>
  );
};

export const TreeOutlineEditor: React.FC<TreeOutlineEditorProps> = ({
  data,
  onChange,
  onSubmit,
  readonly = false,  // ✅ 新增：只读模式，默认为false
  onCopy  // ✅ 新增：复制回调
}) => {
  // 添加调试日志
  // console.log('🌳 TreeOutlineEditor渲染，data长度:', data.length, 'data:', data);

  const generateId = () => Math.random().toString(36).substr(2, 9);

  const updateNodeInTree = (
    nodes: TreeNode[], 
    targetId: string, 
    updater: (node: TreeNode) => TreeNode
  ): TreeNode[] => {
    return nodes.map(node => {
      if (node.id === targetId) {
        return updater(node);
      }
      if (node.children.length > 0) {
        return {
          ...node,
          children: updateNodeInTree(node.children, targetId, updater)
        };
      }
      return node;
    });
  };

  const removeNodeFromTree = (nodes: TreeNode[], targetId: string): TreeNode[] => {
    return nodes.filter(node => {
      if (node.id === targetId) {
        return false;
      }
      if (node.children.length > 0) {
        node.children = removeNodeFromTree(node.children, targetId);
      }
      return true;
    });
  };

  const addNodeToTree = (nodes: TreeNode[], parentId: string): TreeNode[] => {
    return nodes.map(node => {
      if (node.id === parentId) {
        const newNode: TreeNode = {
          id: generateId(),
          title: '标题节点',
          children: [],
          expanded: false, // 新增节点默认不展开
          level: node.level + 1
        };
        return {
          ...node,
          children: [...node.children, newNode],
          expanded: true // 添加子节点时自动展开父节点
        };
      }
      if (node.children.length > 0) {
        return {
          ...node,
          children: addNodeToTree(node.children, parentId)
        };
      }
      return node;
    });
  };

  const handleToggle = (id: string) => {
    // console.log('🔄 切换展开/折叠，ID:', id);
    const newData = updateNodeInTree(data, id, (node) => ({
      ...node,
      expanded: !node.expanded
    }));
    onChange(newData);
  };

  const handleEdit = (id: string, newTitle: string) => {
    // console.log('✏️ 编辑节点，ID:', id, '新标题:', newTitle);
    const newData = updateNodeInTree(data, id, (node) => ({
      ...node,
      title: newTitle
    }));
    onChange(newData);
  };

  const handleAdd = (parentId: string) => {
    // console.log('➕ 添加子节点，父节点ID:', parentId);
    const newData = addNodeToTree(data, parentId);
    onChange(newData);
  };

  const handleDelete = (id: string) => {
    // console.log('❌ 删除节点，ID:', id);
    const newData = removeNodeFromTree(data, id);
    onChange(newData);
  };

  const handleAddRoot = () => {
    // console.log('🚀 添加章节按钮被点击');
    const newNode: TreeNode = {
      id: generateId(),
      title: '新建页面',
      children: [],
      expanded: false, // 新增根节点默认不展开
      level: 1
    };
    // console.log('🚀 创建新节点:', newNode);
    onChange([...data, newNode]);
    // console.log('🚀 调用onChange，新数据长度:', data.length + 1);
  };

  const handleSubmit = () => {
    if (onSubmit) {
      onSubmit(data);
    }
  };

  return (
    // <div className="w-full h-full bg-card border-2 border-gray-300 dark:border-gray-600 rounded-lg flex flex-col relative isolate shadow-sm">
    <div className="w-full h-full bg-card border border-border rounded-lg flex flex-col relative isolate">

      {/* 头部工具栏 - 固定高度 */}
      {/* <div className="flex items-center justify-between p-3 border-b border-gray-300 dark:border-gray-600 bg-card rounded-t-lg shrink-0 relative z-10"> */}
      <div className="flex items-center justify-between p-3 border-b border-border bg-card rounded-t-lg shrink-0 relative z-10">

        <h3 className="text-700 font-medium text-muted-foreground">内容编辑器</h3>
        {onCopy && (
          <Button
            variant="outline"
            size="sm"
            onClick={onCopy}
            className="flex items-center gap-1 h-7 px-2 text-xs bg-green-50 border-green-300 hover:bg-green-100 dark:bg-green-950 dark:border-green-700 dark:hover:bg-green-900"
            title="复制大纲内容"
          >
            <Copy className="h-3 w-3 text-green-700 dark:text-green-300" />
            <span className="text-green-700 dark:text-green-300 font-medium">复制大纲</span>
          </Button>
        )}
      </div>
      
      {/* 主内容区域 - 固定高度，独立滚动 */}
      <div className="flex-1 min-h-0 relative overflow-hidden bg-card/50">
        <div 
          className="absolute inset-0 overflow-y-auto overflow-x-hidden outline-tree-scroll"
          style={{
            scrollbarWidth: 'thin',
            scrollbarColor: 'hsl(var(--muted-foreground) / 0.3) hsl(var(--muted))',
          }}
        >
          <style jsx>{`
            .outline-tree-scroll::-webkit-scrollbar {
              width: 6px;
            }
            .outline-tree-scroll::-webkit-scrollbar-track {
              background: hsl(var(--muted));
              border-radius: 3px;
            }
            .outline-tree-scroll::-webkit-scrollbar-thumb {
              background: hsl(var(--muted-foreground) / 0.3);
              border-radius: 3px;
              border: none;
            }
            .outline-tree-scroll::-webkit-scrollbar-thumb:hover {
              background: hsl(var(--muted-foreground) / 0.5);
            }
            .outline-tree-scroll::-webkit-scrollbar-corner {
              background: transparent;
            }
          `}</style>
          <div className="p-3 min-h-full">
            {data.length === 0 ? (
              <div className="text-center text-muted-foreground py-8">
                <p className="text-sm">暂无页面内容</p>
                <p className="text-xs mt-2 opacity-70">点击"添加页面"开始创建PPT页面</p>
              </div>
            ) : (
              <div className="space-y-1">
                {data.map((node) => (
                  <TreeNodeItem
                    key={node.id}
                    node={node}
                    onToggle={handleToggle}
                    onEdit={handleEdit}
                    onAdd={handleAdd}
                    onDelete={handleDelete}
                    readonly={readonly}  // ✅ 传递readonly prop
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* 底部提示 - 固定高度 */}
      {/* <div className="p-3 border-t border-gray-300 dark:border-gray-600 bg-card rounded-b-lg shrink-0 relative z-10 mb-4"> */}
      <div className="p-3 border-t border-border bg-card rounded-b-lg shrink-0 relative z-10 mb-4">
        <div className="flex items-center justify-between">
          <div className="text-xs text-muted-foreground">
            支持最多三级层次结构 • 点击节点可展开/折叠 • 编辑完成后点击"生成PPT"
          </div>
          {/* {onSubmit && (
            <Button
              variant="outline"
              onClick={handleSubmit}
              className="ml-4 h-7 px-3 text-xs"
              size="sm"
            >
              保存大纲
            </Button>
          )} */}
        </div>
      </div>
    </div>
  );
};
