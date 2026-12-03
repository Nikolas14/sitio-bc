'use client';

import HeaderPadrao from '@/components/HeaderPadrao/HeaderPadrao';
import { useProjectionsManager } from '@/hooks/useProjectionsManager';
import { useUsuario } from '@/hooks/useUsuario';
import { ProjectionSidebarNav } from '../components/ProjectionSidebarNav/ProjectionSidebarNav';
import SideFooter from '@/components/SideFooter/SideFooter';
import ProjectionDetail from '../components/ProjectionDetail/ProjectionDetail';
import ModalConfirmacao from '@/components/ModalConfirmacao/ModalConfirmacao';
import { PageLayout, Sidebar, Main, PageState } from '@/components/PageLayout/PageLayout';
import { useToast } from '@/components/Toast/Toast';

export default function ListaProjecaoPage() {
  const toast = useToast();
  const { podeExcluir } = useUsuario();
  const {
    groupedProjections, loading, error, selectedRef, setSelectedRef,
    activeItems, showModal, setShowModal,
    handleDelete, refresh
  } = useProjectionsManager();

  const onConfirmDelete = async () => {
    const ok = await handleDelete();
    if (ok) toast.success('Projeção excluída.');
    else toast.error(error ?? 'Não foi possível excluir.');
  };

  return (
    <PageLayout>

      {/* BARRA LATERAL */}
      <Sidebar>
        <HeaderPadrao titulo="Projeções" />

        <ProjectionSidebarNav
          groupedProjections={groupedProjections}
          selectedRef={selectedRef}
          setSelectedRef={setSelectedRef}
        />

        <SideFooter onRefresh={refresh} />
      </Sidebar>

      {/* DETALHES */}
      <Main>
        {loading ? (
          <PageState kind="loading" message="Carregando logística..." />
        ) : (
          <ProjectionDetail
            selectedRef={selectedRef}
            activeItems={activeItems}
            onDelete={podeExcluir ? () => setShowModal(true) : undefined}
          />
        )}
      </Main>

      {/* CONFIRMAÇÃO */}
      <ModalConfirmacao
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={onConfirmDelete}
        titulo="Excluir projeção?"
        mensagem={`Tem certeza que deseja excluir a projeção ${selectedRef ?? ''}?`}
      />
    </PageLayout>
  );
}
