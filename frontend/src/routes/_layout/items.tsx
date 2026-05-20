import {
  Container,
  Flex,
  Heading,
  Skeleton,
  Table,
  TableContainer,
  Tbody,
  Td,
  Th,
  Thead,
  Tr,
} from "@chakra-ui/react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute, useNavigate } from "@tanstack/react-router"

import { Suspense } from "react"
import { ErrorBoundary } from "react-error-boundary"
import { ItemsService } from "../../client"
import ActionsMenu from "../../components/Common/ActionsMenu"
import Navbar from "../../components/Common/Navbar"

export const Route = createFileRoute("/_layout/items")({
  validateSearch: (search: Record<string, unknown>) => ({
    search: typeof search.search === "string" ? search.search : "",
  }),
  component: Items,
})

type ItemRow = Awaited<
  ReturnType<typeof ItemsService.readItems>
>["data"][number]

const matchesItemSearch = (item: ItemRow, query: string) => {
  const normalizedQuery = query.trim().toLowerCase()

  if (!normalizedQuery) {
    return true
  }

  return [item.id, item.title, item.description]
    .map((value) => String(value ?? "").toLowerCase())
    .some((value) => value.includes(normalizedQuery))
}

function ItemsTableBody({ search }: { search: string }) {
  const { data: items } = useSuspenseQuery({
    queryKey: ["items"],
    queryFn: () => ItemsService.readItems({}),
  })

  const filteredItems = items.data.filter((item) =>
    matchesItemSearch(item, search),
  )

  return (
    <Tbody>
      {filteredItems.length > 0 ? (
        filteredItems.map((item) => (
          <Tr key={item.id}>
            <Td>{item.id}</Td>
            <Td>{item.title}</Td>
            <Td color={!item.description ? "ui.dim" : "inherit"}>
              {item.description || "N/A"}
            </Td>
            <Td>
              <ActionsMenu type={"Item"} value={item} />
            </Td>
          </Tr>
        ))
      ) : (
        <Tr>
          <Td colSpan={4} color="ui.dim">
            No items match your search.
          </Td>
        </Tr>
      )}
    </Tbody>
  )
}

function ItemsTable({ search }: { search: string }) {
  return (
    <TableContainer>
      <Table size={{ base: "sm", md: "md" }}>
        <Thead>
          <Tr>
            <Th>ID</Th>
            <Th>Title</Th>
            <Th>Description</Th>
            <Th>Actions</Th>
          </Tr>
        </Thead>
        <ErrorBoundary
          fallbackRender={({ error }) => (
            <Tbody>
              <Tr>
                <Td colSpan={4}>Something went wrong: {error.message}</Td>
              </Tr>
            </Tbody>
          )}
        >
          <Suspense
            fallback={
              <Tbody>
                {new Array(5).fill(null).map((_, index) => (
                  <Tr key={index}>
                    {new Array(4).fill(null).map((_, index) => (
                      <Td key={index}>
                        <Flex>
                          <Skeleton height="20px" width="20px" />
                        </Flex>
                      </Td>
                    ))}
                  </Tr>
                ))}
              </Tbody>
            }
          >
            <ItemsTableBody search={search} />
          </Suspense>
        </ErrorBoundary>
      </Table>
    </TableContainer>
  )
}

function Items() {
  const { search } = Route.useSearch()
  const navigate = useNavigate()

  const handleSearchChange = (value: string) => {
    navigate({
      to: "/items",
      search: { search: value },
      replace: true,
    })
  }

  return (
    <Container maxW="full">
      <Heading size="lg" textAlign={{ base: "center", md: "left" }} pt={12}>
        Items Management
      </Heading>

      <Navbar
        type={"Item"}
        searchValue={search}
        onSearchChange={handleSearchChange}
      />
      <ItemsTable search={search} />
    </Container>
  )
}
