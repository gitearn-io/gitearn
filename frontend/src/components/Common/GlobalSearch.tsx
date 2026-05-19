import {
  Badge,
  Box,
  Flex,
  Input,
  InputGroup,
  InputLeftElement,
  List,
  ListItem,
  Spinner,
  Text,
  useColorModeValue,
} from "@chakra-ui/react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { useNavigate } from "@tanstack/react-router"
import { useMemo, useState } from "react"
import { FiSearch } from "react-icons/fi"

import {
  type ItemPublic,
  ItemsService,
  type UserPublic,
  UsersService,
} from "../../client"

const routeResults = [
  { label: "Dashboard", description: "Overview", to: "/" },
  { label: "Items", description: "Items management", to: "/items" },
  { label: "Settings", description: "Your profile settings", to: "/settings" },
  { label: "Admin", description: "User management", to: "/admin" },
]

type SearchResult = {
  id: string
  label: string
  description: string
  type: "Page" | "Item" | "User"
  to: "/" | "/items" | "/settings" | "/admin"
}

const normalize = (value: string | null | undefined) =>
  value?.toLowerCase().trim() ?? ""

const matches = (query: string, ...values: Array<string | null | undefined>) =>
  values.some((value) => normalize(value).includes(query))

const GlobalSearch = () => {
  const [query, setQuery] = useState("")
  const [isFocused, setIsFocused] = useState(false)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const currentUser = queryClient.getQueryData<UserPublic>(["currentUser"])
  const panelBg = useColorModeValue("white", "ui.darkSlate")
  const borderColor = useColorModeValue("gray.200", "whiteAlpha.300")
  const activeBg = useColorModeValue("gray.50", "whiteAlpha.100")
  const trimmedQuery = query.trim().toLowerCase()
  const canSearch = trimmedQuery.length > 0

  const { data: items, isFetching: isFetchingItems } = useQuery({
    queryKey: ["global-search", "items"],
    queryFn: () => ItemsService.readItems({ limit: 100 }),
    enabled: canSearch,
    staleTime: 60_000,
  })

  const { data: users, isFetching: isFetchingUsers } = useQuery({
    queryKey: ["global-search", "users"],
    queryFn: () => UsersService.readUsers({ limit: 100 }),
    enabled: canSearch && Boolean(currentUser?.is_superuser),
    staleTime: 60_000,
  })

  const results = useMemo<SearchResult[]>(() => {
    if (!canSearch) return []

    const visibleRoutes = routeResults.filter((route) => {
      if (route.to === "/admin" && !currentUser?.is_superuser) return false
      return matches(trimmedQuery, route.label, route.description)
    })

    const itemResults =
      items?.data
        .filter((item: ItemPublic) =>
          matches(trimmedQuery, item.title, item.description),
        )
        .slice(0, 5)
        .map((item: ItemPublic) => ({
          id: `item-${item.id}`,
          label: item.title,
          description: item.description || "No description",
          type: "Item" as const,
          to: "/items" as const,
        })) ?? []

    const userResults =
      users?.data
        .filter((user: UserPublic) =>
          matches(trimmedQuery, user.full_name, user.email),
        )
        .slice(0, 5)
        .map((user: UserPublic) => ({
          id: `user-${user.id}`,
          label: user.full_name || user.email,
          description: user.email,
          type: "User" as const,
          to: "/admin" as const,
        })) ?? []

    return [
      ...visibleRoutes.map((route) => ({
        id: `route-${route.to}`,
        label: route.label,
        description: route.description,
        type: "Page" as const,
        to: route.to as SearchResult["to"],
      })),
      ...itemResults,
      ...userResults,
    ].slice(0, 8)
  }, [canSearch, currentUser?.is_superuser, items, trimmedQuery, users])

  const isLoading = canSearch && (isFetchingItems || isFetchingUsers)
  const showPanel = isFocused && canSearch

  const goToResult = (result: SearchResult) => {
    setQuery("")
    setIsFocused(false)
    navigate({ to: result.to })
  }

  return (
    <Box
      position="fixed"
      top={4}
      left={{ base: 16, md: 280 }}
      right={{ base: 4, md: 20 }}
      zIndex={20}
      maxW="560px"
    >
      <InputGroup>
        <InputLeftElement pointerEvents="none">
          <FiSearch color="gray" />
        </InputLeftElement>
        <Input
          aria-label="Global search"
          placeholder="Search pages, items, users"
          bg={panelBg}
          borderColor={borderColor}
          value={query}
          onBlur={() => window.setTimeout(() => setIsFocused(false), 100)}
          onChange={(event) => setQuery(event.target.value)}
          onFocus={() => setIsFocused(true)}
          shadow="sm"
        />
      </InputGroup>

      {showPanel && (
        <Box
          mt={2}
          bg={panelBg}
          border="1px solid"
          borderColor={borderColor}
          borderRadius="lg"
          shadow="lg"
          overflow="hidden"
        >
          {isLoading && results.length === 0 ? (
            <Flex align="center" gap={3} px={4} py={3}>
              <Spinner size="sm" color="ui.main" />
              <Text fontSize="sm" color="ui.dim">
                Searching...
              </Text>
            </Flex>
          ) : results.length > 0 ? (
            <List>
              {results.map((result) => (
                <ListItem
                  as="button"
                  key={result.id}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => goToResult(result)}
                  px={4}
                  py={3}
                  textAlign="left"
                  width="100%"
                  _hover={{ bg: activeBg }}
                >
                  <Flex justify="space-between" gap={3}>
                    <Box minW={0}>
                      <Text fontWeight="medium" noOfLines={1}>
                        {result.label}
                      </Text>
                      <Text color="ui.dim" fontSize="sm" noOfLines={1}>
                        {result.description}
                      </Text>
                    </Box>
                    <Badge alignSelf="center" colorScheme="teal">
                      {result.type}
                    </Badge>
                  </Flex>
                </ListItem>
              ))}
            </List>
          ) : (
            <Text color="ui.dim" fontSize="sm" px={4} py={3}>
              No results found.
            </Text>
          )}
        </Box>
      )}
    </Box>
  )
}

export default GlobalSearch
